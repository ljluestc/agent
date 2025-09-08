/**
 * Advanced Chess Engine with Multi-Agent AI
 * Implements minimax, alpha-beta pruning, and advanced evaluation functions
 */

class ChessEngine {
    constructor() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.gameHistory = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.gameState = 'playing';
        this.selectedSquare = null;
        this.possibleMoves = [];
        this.lastMove = null;
        this.checkStatus = { white: false, black: false };
        this.castlingRights = {
            white: { kingside: true, queenside: true },
            black: { kingside: true, queenside: true }
        };
        this.enPassantTarget = null;
        this.halfMoveClock = 0;
        this.fullMoveNumber = 1;
        
        // AI Configuration
        this.aiDepth = 4;
        this.evaluationWeights = {
            material: 100,
            position: 50,
            mobility: 30,
            kingSafety: 40,
            pawnStructure: 20,
            centerControl: 25
        };
        
        // Opening book
        this.openingBook = this.initializeOpeningBook();
        
        // Endgame tablebase (simplified)
        this.endgameTablebase = new Map();
        
        this.log('Chess Engine initialized');
    }

    initializeBoard() {
        const board = Array(8).fill(null).map(() => Array(8).fill(null));
        
        // Place pieces in starting positions
        const pieceOrder = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
        
        // Black pieces (top)
        for (let col = 0; col < 8; col++) {
            board[0][col] = { type: pieceOrder[col], color: 'black', hasMoved: false };
            board[1][col] = { type: 'pawn', color: 'black', hasMoved: false };
        }
        
        // White pieces (bottom)
        for (let col = 0; col < 8; col++) {
            board[6][col] = { type: 'pawn', color: 'white', hasMoved: false };
            board[7][col] = { type: pieceOrder[col], color: 'white', hasMoved: false };
        }
        
        return board;
    }

    initializeOpeningBook() {
        return {
            'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1': [
                { move: 'e2e4', weight: 0.3 },
                { move: 'd2d4', weight: 0.25 },
                { move: 'g1f3', weight: 0.2 },
                { move: 'c2c4', weight: 0.15 },
                { move: 'b1c3', weight: 0.1 }
            ]
        };
    }

    getPieceSymbol(piece) {
        if (!piece) return '';
        
        const symbols = {
            white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
            black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' }
        };
        
        return symbols[piece.color][piece.type];
    }

    getSquareColor(row, col) {
        return (row + col) % 2 === 0 ? 'light' : 'dark';
    }

    isValidSquare(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    getPieceAt(row, col) {
        if (!this.isValidSquare(row, col)) return null;
        return this.board[row][col];
    }

    setPieceAt(row, col, piece) {
        if (this.isValidSquare(row, col)) {
            this.board[row][col] = piece;
        }
    }

    getAllMoves(color) {
        const moves = [];
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.getPieceAt(row, col);
                if (piece && piece.color === color) {
                    const pieceMoves = this.getPieceMoves(row, col);
                    moves.push(...pieceMoves);
                }
            }
        }
        
        return moves;
    }

    getPieceMoves(row, col) {
        const piece = this.getPieceAt(row, col);
        if (!piece) return [];
        
        const moves = [];
        
        switch (piece.type) {
            case 'pawn':
                moves.push(...this.getPawnMoves(row, col));
                break;
            case 'rook':
                moves.push(...this.getRookMoves(row, col));
                break;
            case 'knight':
                moves.push(...this.getKnightMoves(row, col));
                break;
            case 'bishop':
                moves.push(...this.getBishopMoves(row, col));
                break;
            case 'queen':
                moves.push(...this.getQueenMoves(row, col));
                break;
            case 'king':
                moves.push(...this.getKingMoves(row, col));
                break;
        }
        
        return moves.filter(move => this.isValidMove(move));
    }

    getPawnMoves(row, col) {
        const moves = [];
        const piece = this.getPieceAt(row, col);
        const direction = piece.color === 'white' ? -1 : 1;
        const startRow = piece.color === 'white' ? 6 : 1;
        
        // Forward move
        const forwardRow = row + direction;
        if (this.isValidSquare(forwardRow, col) && !this.getPieceAt(forwardRow, col)) {
            moves.push({ from: { row, col }, to: { row: forwardRow, col }, type: 'move' });
            
            // Double move from starting position
            if (row === startRow) {
                const doubleForwardRow = row + 2 * direction;
                if (this.isValidSquare(doubleForwardRow, col) && !this.getPieceAt(doubleForwardRow, col)) {
                    moves.push({ from: { row, col }, to: { row: doubleForwardRow, col }, type: 'move' });
                }
            }
        }
        
        // Diagonal captures
        for (const colOffset of [-1, 1]) {
            const captureRow = row + direction;
            const captureCol = col + colOffset;
            
            if (this.isValidSquare(captureRow, captureCol)) {
                const targetPiece = this.getPieceAt(captureRow, captureCol);
                if (targetPiece && targetPiece.color !== piece.color) {
                    moves.push({ from: { row, col }, to: { row: captureRow, col: captureCol }, type: 'capture' });
                }
                
                // En passant
                if (this.enPassantTarget && 
                    this.enPassantTarget.row === captureRow && 
                    this.enPassantTarget.col === captureCol) {
                    moves.push({ from: { row, col }, to: { row: captureRow, col: captureCol }, type: 'enpassant' });
                }
            }
        }
        
        return moves;
    }

    getRookMoves(row, col) {
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (const [rowDir, colDir] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + i * rowDir;
                const newCol = col + i * colDir;
                
                if (!this.isValidSquare(newRow, newCol)) break;
                
                const targetPiece = this.getPieceAt(newRow, newCol);
                if (!targetPiece) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'move' });
                } else {
                    if (targetPiece.color !== this.getPieceAt(row, col).color) {
                        moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'capture' });
                    }
                    break;
                }
            }
        }
        
        return moves;
    }

    getKnightMoves(row, col) {
        const moves = [];
        const knightMoves = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];
        
        for (const [rowOffset, colOffset] of knightMoves) {
            const newRow = row + rowOffset;
            const newCol = col + colOffset;
            
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.getPieceAt(newRow, newCol);
                const piece = this.getPieceAt(row, col);
                
                if (!targetPiece) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'move' });
                } else if (targetPiece.color !== piece.color) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'capture' });
                }
            }
        }
        
        return moves;
    }

    getBishopMoves(row, col) {
        const moves = [];
        const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        
        for (const [rowDir, colDir] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + i * rowDir;
                const newCol = col + i * colDir;
                
                if (!this.isValidSquare(newRow, newCol)) break;
                
                const targetPiece = this.getPieceAt(newRow, newCol);
                if (!targetPiece) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'move' });
                } else {
                    if (targetPiece.color !== this.getPieceAt(row, col).color) {
                        moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'capture' });
                    }
                    break;
                }
            }
        }
        
        return moves;
    }

    getQueenMoves(row, col) {
        return [...this.getRookMoves(row, col), ...this.getBishopMoves(row, col)];
    }

    getKingMoves(row, col) {
        const moves = [];
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1], [0, 1],
            [1, -1], [1, 0], [1, 1]
        ];
        
        for (const [rowOffset, colOffset] of directions) {
            const newRow = row + rowOffset;
            const newCol = col + colOffset;
            
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.getPieceAt(newRow, newCol);
                const piece = this.getPieceAt(row, col);
                
                if (!targetPiece) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'move' });
                } else if (targetPiece.color !== piece.color) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol }, type: 'capture' });
                }
            }
        }
        
        // Castling
        moves.push(...this.getCastlingMoves(row, col));
        
        return moves;
    }

    getCastlingMoves(row, col) {
        const moves = [];
        const piece = this.getPieceAt(row, col);
        
        if (!piece || piece.type !== 'king' || piece.hasMoved) return moves;
        
        const color = piece.color;
        const rights = this.castlingRights[color];
        
        // Kingside castling
        if (rights.kingside) {
            const rook = this.getPieceAt(row, 7);
            if (rook && rook.type === 'rook' && !rook.hasMoved) {
                // Check if squares between king and rook are empty
                let canCastle = true;
                for (let c = col + 1; c < 7; c++) {
                    if (this.getPieceAt(row, c)) {
                        canCastle = false;
                        break;
                    }
                }
                
                if (canCastle) {
                    moves.push({ 
                        from: { row, col }, 
                        to: { row, col + 2 }, 
                        type: 'castling',
                        rookFrom: { row, col: 7 },
                        rookTo: { row, col: 5 }
                    });
                }
            }
        }
        
        // Queenside castling
        if (rights.queenside) {
            const rook = this.getPieceAt(row, 0);
            if (rook && rook.type === 'rook' && !rook.hasMoved) {
                // Check if squares between king and rook are empty
                let canCastle = true;
                for (let c = 1; c < col; c++) {
                    if (this.getPieceAt(row, c)) {
                        canCastle = false;
                        break;
                    }
                }
                
                if (canCastle) {
                    moves.push({ 
                        from: { row, col }, 
                        to: { row, col - 2 }, 
                        type: 'castling',
                        rookFrom: { row, col: 0 },
                        rookTo: { row, col: 3 }
                    });
                }
            }
        }
        
        return moves;
    }

    isValidMove(move) {
        // Make a temporary move to check if it's valid
        const originalBoard = this.board.map(row => row.map(cell => cell ? { ...cell } : null));
        const originalCurrentPlayer = this.currentPlayer;
        
        this.makeMove(move);
        const isValid = !this.isInCheck(this.currentPlayer === 'white' ? 'black' : 'white');
        
        // Restore original state
        this.board = originalBoard;
        this.currentPlayer = originalCurrentPlayer;
        
        return isValid;
    }

    makeMove(move) {
        const { from, to, type } = move;
        const piece = this.getPieceAt(from.row, from.col);
        
        if (!piece) return false;
        
        // Handle special moves
        if (type === 'castling') {
            this.handleCastling(move);
        } else if (type === 'enpassant') {
            this.handleEnPassant(move);
        } else if (type === 'promotion') {
            this.handlePromotion(move);
        } else {
            // Regular move
            const capturedPiece = this.getPieceAt(to.row, to.col);
            if (capturedPiece) {
                this.capturedPieces[this.currentPlayer].push(capturedPiece);
            }
            
            this.setPieceAt(to.row, to.col, { ...piece, hasMoved: true });
            this.setPieceAt(from.row, from.col, null);
        }
        
        // Update game state
        this.moveHistory.push(move);
        this.lastMove = move;
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        if (this.currentPlayer === 'white') {
            this.fullMoveNumber++;
        }
        
        // Update en passant target
        this.updateEnPassantTarget(move);
        
        // Check for check/checkmate/stalemate
        this.updateGameState();
        
        return true;
    }

    handleCastling(move) {
        const { from, to, rookFrom, rookTo } = move;
        const king = this.getPieceAt(from.row, from.col);
        const rook = this.getPieceAt(rookFrom.row, rookFrom.col);
        
        // Move king
        this.setPieceAt(to.row, to.col, { ...king, hasMoved: true });
        this.setPieceAt(from.row, from.col, null);
        
        // Move rook
        this.setPieceAt(rookTo.row, rookTo.col, { ...rook, hasMoved: true });
        this.setPieceAt(rookFrom.row, rookFrom.col, null);
        
        // Update castling rights
        this.castlingRights[king.color] = { kingside: false, queenside: false };
    }

    handleEnPassant(move) {
        const { from, to } = move;
        const piece = this.getPieceAt(from.row, from.col);
        const capturedPawnRow = from.row;
        const capturedPawnCol = to.col;
        
        // Move pawn
        this.setPieceAt(to.row, to.col, { ...piece, hasMoved: true });
        this.setPieceAt(from.row, from.col, null);
        
        // Remove captured pawn
        const capturedPiece = this.getPieceAt(capturedPawnRow, capturedPawnCol);
        this.capturedPieces[this.currentPlayer].push(capturedPiece);
        this.setPieceAt(capturedPawnRow, capturedPawnCol, null);
    }

    handlePromotion(move) {
        const { from, to, promotionPiece = 'queen' } = move;
        const piece = this.getPieceAt(from.row, from.col);
        
        this.setPieceAt(to.row, to.col, { 
            type: promotionPiece, 
            color: piece.color, 
            hasMoved: true 
        });
        this.setPieceAt(from.row, from.col, null);
    }

    updateEnPassantTarget(move) {
        const { from, to } = move;
        const piece = this.getPieceAt(to.row, to.col);
        
        if (piece && piece.type === 'pawn' && Math.abs(to.row - from.row) === 2) {
            this.enPassantTarget = {
                row: (from.row + to.row) / 2,
                col: to.col
            };
        } else {
            this.enPassantTarget = null;
        }
    }

    isInCheck(color) {
        const kingPosition = this.findKing(color);
        if (!kingPosition) return false;
        
        const opponentColor = color === 'white' ? 'black' : 'white';
        const opponentMoves = this.getAllMoves(opponentColor);
        
        return opponentMoves.some(move => 
            move.to.row === kingPosition.row && move.to.col === kingPosition.col
        );
    }

    findKing(color) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.getPieceAt(row, col);
                if (piece && piece.type === 'king' && piece.color === color) {
                    return { row, col };
                }
            }
        }
        return null;
    }

    updateGameState() {
        const currentPlayerInCheck = this.isInCheck(this.currentPlayer);
        this.checkStatus[this.currentPlayer] = currentPlayerInCheck;
        
        const legalMoves = this.getAllMoves(this.currentPlayer).filter(move => this.isValidMove(move));
        
        if (legalMoves.length === 0) {
            if (currentPlayerInCheck) {
                this.gameState = this.currentPlayer === 'white' ? 'black_wins' : 'white_wins';
            } else {
                this.gameState = 'stalemate';
            }
        } else if (currentPlayerInCheck) {
            this.gameState = 'check';
        } else {
            this.gameState = 'playing';
        }
    }

    // AI Methods
    getBestMove(depth = this.aiDepth) {
        const startTime = Date.now();
        const moves = this.getAllMoves(this.currentPlayer).filter(move => this.isValidMove(move));
        
        if (moves.length === 0) return null;
        
        // Check opening book
        const fen = this.getFEN();
        if (this.openingBook[fen]) {
            const openingMoves = this.openingBook[fen];
            const randomMove = openingMoves[Math.floor(Math.random() * openingMoves.length)];
            const move = this.parseMoveNotation(randomMove.move);
            if (move && this.isValidMove(move)) {
                this.log(`Using opening book move: ${randomMove.move}`);
                return move;
            }
        }
        
        // Use minimax with alpha-beta pruning
        let bestMove = null;
        let bestScore = this.currentPlayer === 'white' ? -Infinity : Infinity;
        
        for (const move of moves) {
            this.makeMove(move);
            const score = this.minimax(depth - 1, -Infinity, Infinity, false);
            this.undoMove();
            
            if (this.currentPlayer === 'white' && score > bestScore) {
                bestScore = score;
                bestMove = move;
            } else if (this.currentPlayer === 'black' && score < bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        
        const timeTaken = Date.now() - startTime;
        this.log(`AI move calculated in ${timeTaken}ms (depth: ${depth}, score: ${bestScore.toFixed(2)})`);
        
        return bestMove;
    }

    minimax(depth, alpha, beta, maximizingPlayer) {
        if (depth === 0) {
            return this.evaluatePosition();
        }
        
        const moves = this.getAllMoves(this.currentPlayer).filter(move => this.isValidMove(move));
        
        if (moves.length === 0) {
            if (this.isInCheck(this.currentPlayer)) {
                return maximizingPlayer ? -10000 : 10000; // Checkmate
            }
            return 0; // Stalemate
        }
        
        if (maximizingPlayer) {
            let maxEval = -Infinity;
            for (const move of moves) {
                this.makeMove(move);
                const eval = this.minimax(depth - 1, alpha, beta, false);
                this.undoMove();
                maxEval = Math.max(maxEval, eval);
                alpha = Math.max(alpha, eval);
                if (beta <= alpha) break; // Alpha-beta pruning
            }
            return maxEval;
        } else {
            let minEval = Infinity;
            for (const move of moves) {
                this.makeMove(move);
                const eval = this.minimax(depth - 1, alpha, beta, true);
                this.undoMove();
                minEval = Math.min(minEval, eval);
                beta = Math.min(beta, eval);
                if (beta <= alpha) break; // Alpha-beta pruning
            }
            return minEval;
        }
    }

    evaluatePosition() {
        let score = 0;
        
        // Material evaluation
        score += this.evaluateMaterial();
        
        // Position evaluation
        score += this.evaluatePosition();
        
        // Mobility evaluation
        score += this.evaluateMobility();
        
        // King safety
        score += this.evaluateKingSafety();
        
        // Pawn structure
        score += this.evaluatePawnStructure();
        
        // Center control
        score += this.evaluateCenterControl();
        
        return score;
    }

    evaluateMaterial() {
        const pieceValues = {
            pawn: 100,
            knight: 320,
            bishop: 330,
            rook: 500,
            queen: 900,
            king: 20000
        };
        
        let score = 0;
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.getPieceAt(row, col);
                if (piece) {
                    const value = pieceValues[piece.type];
                    score += piece.color === 'white' ? value : -value;
                }
            }
        }
        
        return score * this.evaluationWeights.material;
    }

    evaluatePosition() {
        const pieceSquareTables = {
            pawn: [
                [0,  0,  0,  0,  0,  0,  0,  0],
                [50, 50, 50, 50, 50, 50, 50, 50],
                [10, 10, 20, 30, 30, 20, 10, 10],
                [5,  5, 10, 25, 25, 10,  5,  5],
                [0,  0,  0, 20, 20,  0,  0,  0],
                [5, -5,-10,  0,  0,-10, -5,  5],
                [5, 10, 10,-20,-20, 10, 10,  5],
                [0,  0,  0,  0,  0,  0,  0,  0]
            ],
            knight: [
                [-50,-40,-30,-30,-30,-30,-40,-50],
                [-40,-20,  0,  0,  0,  0,-20,-40],
                [-30,  0, 10, 15, 15, 10,  0,-30],
                [-30,  5, 15, 20, 20, 15,  5,-30],
                [-30,  0, 15, 20, 20, 15,  0,-30],
                [-30,  5, 10, 15, 15, 10,  5,-30],
                [-40,-20,  0,  5,  5,  0,-20,-40],
                [-50,-40,-30,-30,-30,-30,-40,-50]
            ],
            bishop: [
                [-20,-10,-10,-10,-10,-10,-10,-20],
                [-10,  0,  0,  0,  0,  0,  0,-10],
                [-10,  0,  5, 10, 10,  5,  0,-10],
                [-10,  5,  5, 10, 10,  5,  5,-10],
                [-10,  0, 10, 10, 10, 10,  0,-10],
                [-10, 10, 10, 10, 10, 10, 10,-10],
                [-10,  5,  0,  0,  0,  0,  5,-10],
                [-20,-10,-10,-10,-10,-10,-10,-20]
            ],
            rook: [
                [0,  0,  0,  0,  0,  0,  0,  0],
                [5, 10, 10, 10, 10, 10, 10,  5],
                [-5,  0,  0,  0,  0,  0,  0, -5],
                [-5,  0,  0,  0,  0,  0,  0, -5],
                [-5,  0,  0,  0,  0,  0,  0, -5],
                [-5,  0,  0,  0,  0,  0,  0, -5],
                [-5,  0,  0,  0,  0,  0,  0, -5],
                [0,  0,  0,  5,  5,  0,  0,  0]
            ],
            queen: [
                [-20,-10,-10, -5, -5,-10,-10,-20],
                [-10,  0,  0,  0,  0,  0,  0,-10],
                [-10,  0,  5,  5,  5,  5,  0,-10],
                [-5,  0,  5,  5,  5,  5,  0, -5],
                [0,  0,  5,  5,  5,  5,  0, -5],
                [-10,  5,  5,  5,  5,  5,  0,-10],
                [-10,  0,  5,  0,  0,  0,  0,-10],
                [-20,-10,-10, -5, -5,-10,-10,-20]
            ],
            king: [
                [-30,-40,-40,-50,-50,-40,-40,-30],
                [-30,-40,-40,-50,-50,-40,-40,-30],
                [-30,-40,-40,-50,-50,-40,-40,-30],
                [-30,-40,-40,-50,-50,-40,-40,-30],
                [-20,-30,-30,-40,-40,-30,-30,-20],
                [-10,-20,-20,-20,-20,-20,-20,-10],
                [20, 20,  0,  0,  0,  0, 20, 20],
                [20, 30, 10,  0,  0, 10, 30, 20]
            ]
        };
        
        let score = 0;
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.getPieceAt(row, col);
                if (piece && piece.type !== 'king') {
                    const table = pieceSquareTables[piece.type];
                    const value = piece.color === 'white' ? 
                        table[row][col] : 
                        table[7-row][col];
                    score += value;
                }
            }
        }
        
        return score * this.evaluationWeights.position;
    }

    evaluateMobility() {
        const whiteMoves = this.getAllMoves('white').length;
        const blackMoves = this.getAllMoves('black').length;
        return (whiteMoves - blackMoves) * this.evaluationWeights.mobility;
    }

    evaluateKingSafety() {
        let score = 0;
        
        // Evaluate king safety for both sides
        for (const color of ['white', 'black']) {
            const kingPos = this.findKing(color);
            if (!kingPos) continue;
            
            let safety = 0;
            
            // Check for pawn shield
            const direction = color === 'white' ? -1 : 1;
            for (let colOffset of [-1, 0, 1]) {
                const pawnRow = kingPos.row + direction;
                const pawnCol = kingPos.col + colOffset;
                if (this.isValidSquare(pawnRow, pawnCol)) {
                    const pawn = this.getPieceAt(pawnRow, pawnCol);
                    if (pawn && pawn.type === 'pawn' && pawn.color === color) {
                        safety += 20;
                    }
                }
            }
            
            // Check for piece protection
            const protectingPieces = this.getPieceMoves(kingPos.row, kingPos.col)
                .filter(move => {
                    const piece = this.getPieceAt(move.to.row, move.to.col);
                    return piece && piece.color === color;
                }).length;
            
            safety += protectingPieces * 10;
            
            score += color === 'white' ? safety : -safety;
        }
        
        return score * this.evaluationWeights.kingSafety;
    }

    evaluatePawnStructure() {
        let score = 0;
        
        // Evaluate pawn structure for both sides
        for (const color of ['white', 'black']) {
            const pawns = [];
            
            // Collect pawn positions
            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 8; col++) {
                    const piece = this.getPieceAt(row, col);
                    if (piece && piece.type === 'pawn' && piece.color === color) {
                        pawns.push({ row, col });
                    }
                }
            }
            
            // Evaluate pawn structure
            let structureScore = 0;
            
            // Check for doubled pawns
            const pawnsByCol = {};
            pawns.forEach(pawn => {
                if (!pawnsByCol[pawn.col]) pawnsByCol[pawn.col] = [];
                pawnsByCol[pawn.col].push(pawn);
            });
            
            Object.values(pawnsByCol).forEach(columnPawns => {
                if (columnPawns.length > 1) {
                    structureScore -= 20 * (columnPawns.length - 1); // Penalty for doubled pawns
                }
            });
            
            // Check for isolated pawns
            pawns.forEach(pawn => {
                let isIsolated = true;
                for (let colOffset of [-1, 1]) {
                    const adjacentCol = pawn.col + colOffset;
                    if (adjacentCol >= 0 && adjacentCol < 8) {
                        const hasAdjacentPawn = pawns.some(p => p.col === adjacentCol);
                        if (hasAdjacentPawn) {
                            isIsolated = false;
                            break;
                        }
                    }
                }
                if (isIsolated) {
                    structureScore -= 15; // Penalty for isolated pawns
                }
            });
            
            // Check for passed pawns
            pawns.forEach(pawn => {
                const direction = color === 'white' ? -1 : 1;
                let isPassed = true;
                
                for (let row = pawn.row + direction; row >= 0 && row < 8; row += direction) {
                    for (let colOffset of [-1, 0, 1]) {
                        const checkCol = pawn.col + colOffset;
                        if (this.isValidSquare(row, checkCol)) {
                            const piece = this.getPieceAt(row, checkCol);
                            if (piece && piece.type === 'pawn' && piece.color !== color) {
                                isPassed = false;
                                break;
                            }
                        }
                    }
                    if (!isPassed) break;
                }
                
                if (isPassed) {
                    structureScore += 20; // Bonus for passed pawns
                }
            });
            
            score += color === 'white' ? structureScore : -structureScore;
        }
        
        return score * this.evaluationWeights.pawnStructure;
    }

    evaluateCenterControl() {
        const centerSquares = [
            [3, 3], [3, 4], [4, 3], [4, 4]
        ];
        
        let score = 0;
        
        for (const [row, col] of centerSquares) {
            const piece = this.getPieceAt(row, col);
            if (piece) {
                score += piece.color === 'white' ? 10 : -10;
            }
            
            // Also check for pieces attacking center squares
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const attackingPiece = this.getPieceAt(r, c);
                    if (attackingPiece) {
                        const moves = this.getPieceMoves(r, c);
                        const attacksCenter = moves.some(move => 
                            move.to.row === row && move.to.col === col
                        );
                        
                        if (attacksCenter) {
                            score += attackingPiece.color === 'white' ? 5 : -5;
                        }
                    }
                }
            }
        }
        
        return score * this.evaluationWeights.centerControl;
    }

    undoMove() {
        if (this.moveHistory.length === 0) return false;
        
        const lastMove = this.moveHistory.pop();
        const { from, to, type } = lastMove;
        
        // Restore the piece
        const piece = this.getPieceAt(to.row, to.col);
        this.setPieceAt(from.row, from.col, { ...piece, hasMoved: false });
        this.setPieceAt(to.row, to.col, null);
        
        // Handle special moves
        if (type === 'castling') {
            const { rookFrom, rookTo } = lastMove;
            const rook = this.getPieceAt(rookTo.row, rookTo.col);
            this.setPieceAt(rookFrom.row, rookFrom.col, { ...rook, hasMoved: false });
            this.setPieceAt(rookTo.row, rookTo.col, null);
        } else if (type === 'enpassant') {
            // Restore captured pawn
            const capturedPawn = this.capturedPieces[this.currentPlayer].pop();
            this.setPieceAt(from.row, to.col, capturedPawn);
        } else if (type === 'capture') {
            // Restore captured piece
            const capturedPiece = this.capturedPieces[this.currentPlayer].pop();
            this.setPieceAt(to.row, to.col, capturedPiece);
        }
        
        // Switch back to previous player
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        // Update game state
        this.updateGameState();
        
        return true;
    }

    getFEN() {
        let fen = '';
        
        // Board position
        for (let row = 0; row < 8; row++) {
            let emptyCount = 0;
            for (let col = 0; col < 8; col++) {
                const piece = this.getPieceAt(row, col);
                if (piece) {
                    if (emptyCount > 0) {
                        fen += emptyCount;
                        emptyCount = 0;
                    }
                    const symbol = piece.type === 'pawn' ? '' : piece.type[0].toUpperCase();
                    fen += piece.color === 'white' ? symbol : symbol.toLowerCase();
                } else {
                    emptyCount++;
                }
            }
            if (emptyCount > 0) {
                fen += emptyCount;
            }
            if (row < 7) fen += '/';
        }
        
        // Active color
        fen += ' ' + (this.currentPlayer === 'white' ? 'w' : 'b');
        
        // Castling rights
        let castling = '';
        if (this.castlingRights.white.kingside) castling += 'K';
        if (this.castlingRights.white.queenside) castling += 'Q';
        if (this.castlingRights.black.kingside) castling += 'k';
        if (this.castlingRights.black.queenside) castling += 'q';
        fen += ' ' + (castling || '-');
        
        // En passant target
        fen += ' ' + (this.enPassantTarget ? 
            String.fromCharCode(97 + this.enPassantTarget.col) + (8 - this.enPassantTarget.row) : '-');
        
        // Halfmove clock
        fen += ' ' + this.halfMoveClock;
        
        // Fullmove number
        fen += ' ' + this.fullMoveNumber;
        
        return fen;
    }

    parseMoveNotation(notation) {
        if (notation.length < 4) return null;
        
        const fromCol = notation.charCodeAt(0) - 97; // a-h to 0-7
        const fromRow = 8 - parseInt(notation[1]); // 1-8 to 7-0
        const toCol = notation.charCodeAt(2) - 97;
        const toRow = 8 - parseInt(notation[3]);
        
        return {
            from: { row: fromRow, col: fromCol },
            to: { row: toRow, col: toCol },
            type: 'move'
        };
    }

    log(message) {
        console.log(`[ChessEngine] ${message}`);
    }

    // Public API methods
    reset() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.gameHistory = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.gameState = 'playing';
        this.selectedSquare = null;
        this.possibleMoves = [];
        this.lastMove = null;
        this.checkStatus = { white: false, black: false };
        this.castlingRights = {
            white: { kingside: true, queenside: true },
            black: { kingside: true, queenside: true }
        };
        this.enPassantTarget = null;
        this.halfMoveClock = 0;
        this.fullMoveNumber = 1;
        
        this.log('Game reset');
    }

    getBoard() {
        return this.board;
    }

    getCurrentPlayer() {
        return this.currentPlayer;
    }

    getGameState() {
        return this.gameState;
    }

    getMoveCount() {
        return this.moveHistory.length;
    }

    getLastMove() {
        return this.lastMove;
    }

    isGameOver() {
        return this.gameState !== 'playing' && this.gameState !== 'check';
    }

    getWinner() {
        if (this.gameState === 'white_wins') return 'white';
        if (this.gameState === 'black_wins') return 'black';
        return null;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChessEngine;
}
