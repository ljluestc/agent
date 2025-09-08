const { Chess } = require('chess.js');
const EventEmitter = require('events');

class ChessGame extends EventEmitter {
    constructor(agent1, agent2) {
        super();
        this.id = this.generateId();
        this.agent1 = agent1;
        this.agent2 = agent2;
        this.game = new Chess();
        this.status = 'active';
        this.moves = [];
        this.winner = null;
        this.createdAt = new Date();
        this.gameHistory = [];
        this.currentPlayer = agent1;
        this.moveCount = 0;
        this.maxMoves = 200; // Prevent infinite games
        
        this.initializeGame();
    }

    generateId() {
        return 'game_' + Math.random().toString(36).substr(2, 9);
    }

    initializeGame() {
        console.log(`🎮 Starting game between ${this.agent1.name} and ${this.agent2.name}`);
        this.emit('gameStarted', {
            gameId: this.id,
            agent1: this.agent1.name,
            agent2: this.agent2.name
        });
    }

    async makeMove() {
        try {
            if (this.status !== 'active') {
                throw new Error('Game is not active');
            }

            if (this.moveCount >= this.maxMoves) {
                this.status = 'draw';
                this.emit('gameEnded', { gameId: this.id, result: 'draw', reason: 'max_moves' });
                return null;
            }

            // Get current position
            const position = this.game.fen();
            const currentAgent = this.currentPlayer;
            
            // Agent thinks about the position
            const move = await currentAgent.think(position, this.game);
            
            // Validate move
            if (!this.game.moves().includes(move)) {
                throw new Error(`Invalid move: ${move}`);
            }

            // Make the move
            const moveResult = this.game.move(move);
            this.moves.push({
                move: move,
                agent: currentAgent.name,
                timestamp: new Date(),
                fen: this.game.fen()
            });

            // Add to game history
            this.gameHistory.push({
                fen: position,
                game: new Chess(position),
                move: move,
                agent: currentAgent.name
            });

            this.moveCount++;

            // Check for game end
            if (this.game.isGameOver()) {
                this.handleGameEnd();
            }

            // Switch players
            this.currentPlayer = this.currentPlayer === this.agent1 ? this.agent2 : this.agent1;

            // Emit move event
            this.emit('moveMade', {
                gameId: this.id,
                move: move,
                agent: currentAgent.name,
                fen: this.game.fen(),
                moveCount: this.moveCount
            });

            return {
                move: move,
                agent: currentAgent.name,
                fen: this.game.fen(),
                moveCount: this.moveCount
            };

        } catch (error) {
            console.error(`❌ Error making move in game ${this.id}:`, error);
            this.status = 'error';
            this.emit('gameError', { gameId: this.id, error: error.message });
            throw error;
        }
    }

    handleGameEnd() {
        if (this.game.isCheckmate()) {
            this.status = 'checkmate';
            this.winner = this.game.turn() === 'w' ? this.agent2 : this.agent1;
            this.emit('gameEnded', { 
                gameId: this.id, 
                result: 'checkmate', 
                winner: this.winner.name 
            });
        } else if (this.game.isDraw()) {
            this.status = 'draw';
            this.emit('gameEnded', { 
                gameId: this.id, 
                result: 'draw', 
                reason: this.game.isDraw() 
            });
        } else if (this.game.isStalemate()) {
            this.status = 'stalemate';
            this.emit('gameEnded', { 
                gameId: this.id, 
                result: 'stalemate' 
            });
        }

        // Update agent stats
        this.updateAgentStats();
    }

    updateAgentStats() {
        if (this.winner) {
            this.winner.updateStats('win');
            const loser = this.winner === this.agent1 ? this.agent2 : this.agent1;
            loser.updateStats('loss');
        } else {
            this.agent1.updateStats('draw');
            this.agent2.updateStats('draw');
        }

        // Agents learn from the game
        this.agent1.learnFromGame(this.gameHistory, this.getAgentResult(this.agent1));
        this.agent2.learnFromGame(this.gameHistory, this.getAgentResult(this.agent2));
    }

    getAgentResult(agent) {
        if (this.winner === agent) return 'win';
        if (this.winner && this.winner !== agent) return 'loss';
        return 'draw';
    }

    getState() {
        return {
            id: this.id,
            status: this.status,
            moves: this.moves,
            winner: this.winner ? this.winner.name : null,
            currentPlayer: this.currentPlayer.name,
            moveCount: this.moveCount,
            fen: this.game.fen(),
            createdAt: this.createdAt,
            agent1: this.agent1.name,
            agent2: this.agent2.name
        };
    }

    getBoard() {
        return this.game.board();
    }

    getFen() {
        return this.game.fen();
    }

    getPgn() {
        return this.game.pgn();
    }

    isGameOver() {
        return this.game.isGameOver();
    }

    getMoves() {
        return this.game.moves();
    }

    getMoveCount() {
        return this.moveCount;
    }

    getWinner() {
        return this.winner;
    }

    getStatus() {
        return this.status;
    }

    // Utility methods for analysis
    getMaterialBalance() {
        const pieceValues = { 'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0 };
        let material = 0;
        
        const board = this.game.board();
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece) {
                    const value = pieceValues[piece.type];
                    material += piece.color === 'w' ? value : -value;
                }
            }
        }
        
        return material;
    }

    getPositionEvaluation() {
        const material = this.getMaterialBalance();
        const centerControl = this.getCenterControl();
        const kingSafety = this.getKingSafety();
        
        return {
            material,
            centerControl,
            kingSafety,
            total: material + centerControl + kingSafety
        };
    }

    getCenterControl() {
        const centerSquares = ['d4', 'd5', 'e4', 'e5'];
        let control = 0;
        
        for (const square of centerSquares) {
            const piece = this.game.get(square);
            if (piece) {
                control += piece.color === 'w' ? 1 : -1;
            }
        }
        
        return control;
    }

    getKingSafety() {
        const board = this.game.board();
        const turn = this.game.turn();
        
        // Find king position
        let kingPos = null;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && piece.type === 'k' && piece.color === turn) {
                    kingPos = { row, col };
                    break;
                }
            }
        }
        
        if (!kingPos) return 0;
        
        // Count pieces around king
        let safety = 0;
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const newRow = kingPos.row + dr;
                const newCol = kingPos.col + dc;
                if (newRow >= 0 && newRow < 8 && newCol >= 0 && newCol < 8) {
                    const piece = board[newRow][newCol];
                    if (piece && piece.color === turn) {
                        safety++;
                    }
                }
            }
        }
        
        return safety;
    }

    // Export game data
    exportGame() {
        return {
            id: this.id,
            agent1: this.agent1.name,
            agent2: this.agent2.name,
            moves: this.moves,
            pgn: this.getPgn(),
            fen: this.getFen(),
            status: this.status,
            winner: this.winner ? this.winner.name : null,
            createdAt: this.createdAt,
            gameHistory: this.gameHistory
        };
    }
}

module.exports = ChessGame;
