// YOLO Agent Chess AI Demo - Self-Training Multi-Agent System
// Integrates with auto-accept functionality from test.js

class YOLOChessAgent {
    constructor() {
        this.chess = null;
        this.agents = [];
        this.trainingData = [];
        this.testResults = [];
        this.isTraining = false;
        this.isAutoAccepting = false;
        this.currentGame = null;
        this.selectedSquare = null;
        this.possibleMoves = [];
        
        // Initialize the demo
        this.init();
    }

    init() {
        this.setupChessBoard();
        this.setupEventListeners();
        this.initializeAgents();
        this.startAutoAccept();
        this.simulateCursorConversation();
        this.runInitialTests();
    }

    setupChessBoard() {
        const board = document.getElementById('chessBoard');
        if (!board) return;
        
        board.innerHTML = '';
        
        // Create 8x8 chess board
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `chess-square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                square.dataset.position = `${String.fromCharCode(97 + col)}${8 - row}`;
                
                // Add piece to square
                const piece = this.getInitialPiece(row, col);
                if (piece) {
                    square.textContent = piece;
                }
                
                square.addEventListener('click', () => this.handleSquareClick(square));
                board.appendChild(square);
            }
        }
    }

    getInitialPiece(row, col) {
        const pieces = {
            0: ['♜', '♞', '♝', '♛', '♚', '♝', '♞', '♜'],
            1: ['♟', '♟', '♟', '♟', '♟', '♟', '♟', '♟'],
            6: ['♙', '♙', '♙', '♙', '♙', '♙', '♙', '♙'],
            7: ['♖', '♘', '♗', '♕', '♔', '♗', '♘', '♖']
        };
        return pieces[row] ? pieces[row][col] : '';
    }

    handleSquareClick(square) {
        const row = parseInt(square.dataset.row);
        const col = parseInt(square.dataset.col);
        
        if (this.selectedSquare) {
            // Try to make a move
            if (this.isValidMove(this.selectedSquare, square)) {
                this.makeMove(this.selectedSquare, square);
                this.clearSelection();
            } else {
                this.clearSelection();
                this.selectSquare(square);
            }
        } else {
            this.selectSquare(square);
        }
    }

    selectSquare(square) {
        this.clearSelection();
        this.selectedSquare = square;
        square.classList.add('selected');
        
        // Highlight possible moves
        this.possibleMoves = this.getPossibleMoves(square);
        this.possibleMoves.forEach(move => {
            const targetSquare = document.querySelector(`[data-position="${move}"]`);
            if (targetSquare) {
                targetSquare.classList.add('possible-move');
            }
        });
    }

    clearSelection() {
        document.querySelectorAll('.chess-square').forEach(square => {
            square.classList.remove('selected', 'possible-move');
        });
        this.selectedSquare = null;
        this.possibleMoves = [];
    }

    isValidMove(fromSquare, toSquare) {
        // Simplified move validation
        const fromPos = fromSquare.dataset.position;
        const toPos = toSquare.dataset.position;
        return this.possibleMoves.includes(toPos);
    }

    makeMove(fromSquare, toSquare) {
        const piece = fromSquare.textContent;
        toSquare.textContent = piece;
        fromSquare.textContent = '';
        
        // Update game state
        this.updateGameState();
        
        // Trigger AI move if it's AI's turn
        if (this.isTraining) {
            setTimeout(() => this.makeAIMove(), 1000);
        }
    }

    makeAIMove() {
        // Simulate AI thinking and making a move
        const availableMoves = this.getAvailableMoves();
        if (availableMoves.length > 0) {
            const randomMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
            this.executeAIMove(randomMove);
        }
    }

    getAvailableMoves() {
        // Simplified - return all possible moves
        const moves = [];
        document.querySelectorAll('.chess-square').forEach(square => {
            if (square.textContent && square.textContent.match(/[♔♕♖♗♘♙]/)) {
                const fromPos = square.dataset.position;
                const possibleMoves = this.getPossibleMoves(square);
                possibleMoves.forEach(toPos => {
                    moves.push({ from: fromPos, to: toPos });
                });
            }
        });
        return moves;
    }

    executeAIMove(move) {
        const fromSquare = document.querySelector(`[data-position="${move.from}"]`);
        const toSquare = document.querySelector(`[data-position="${move.to}"]`);
        
        if (fromSquare && toSquare) {
            this.makeMove(fromSquare, toSquare);
        }
    }

    getPossibleMoves(square) {
        // Simplified possible moves calculation
        const moves = [];
        const row = parseInt(square.dataset.row);
        const col = parseInt(square.dataset.col);
        const piece = square.textContent;
        
        if (!piece) return moves;
        
        // Basic move patterns for different pieces
        if (piece === '♙') { // White pawn
            if (row > 0) {
                const newPos = `${String.fromCharCode(97 + col)}${8 - (row - 1)}`;
                moves.push(newPos);
            }
        } else if (piece === '♟') { // Black pawn
            if (row < 7) {
                const newPos = `${String.fromCharCode(97 + col)}${8 - (row + 1)}`;
                moves.push(newPos);
            }
        } else if (piece === '♔' || piece === '♚') { // King
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr === 0 && dc === 0) continue;
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (newRow >= 0 && newRow < 8 && newCol >= 0 && newCol < 8) {
                        const newPos = `${String.fromCharCode(97 + newCol)}${8 - newRow}`;
                        moves.push(newPos);
                    }
                }
            }
        }
        
        return moves;
    }

    updateGameState() {
        // Update game status and metrics
        const gameStatus = document.getElementById('gameStatus');
        const gameStatusText = document.getElementById('gameStatusText');
        
        if (gameStatus && gameStatusText) {
            if (this.isTraining) {
                gameStatus.className = 'status-dot training';
                gameStatusText.textContent = 'AI Training';
            } else {
                gameStatus.className = 'status-dot running';
                gameStatusText.textContent = 'Game Active';
            }
        }
    }

    initializeAgents() {
        // Create multiple AI agents for self-play
        this.agents = [
            { id: 'agent1', name: 'Alpha Agent', elo: 1200, wins: 0, losses: 0, draws: 0 },
            { id: 'agent2', name: 'Beta Agent', elo: 1200, wins: 0, losses: 0, draws: 0 },
            { id: 'agent3', name: 'Gamma Agent', elo: 1200, wins: 0, losses: 0, draws: 0 }
        ];
        
        this.updateAgentConversation('system', 'Multi-agent system initialized with 3 AI agents');
    }

    startAutoAccept() {
        // Integrate with the auto-accept functionality from test.js
        if (typeof globalThis.simpleAccept !== 'undefined') {
            this.isAutoAccepting = true;
            globalThis.simpleAccept.start();
            this.updateAutoAcceptStatus();
        }
    }

    updateAutoAcceptStatus() {
        const statusDot = document.getElementById('autoAcceptStatus');
        const statusText = document.getElementById('autoAcceptText');
        
        if (statusDot && statusText) {
            if (this.isAutoAccepting) {
                statusDot.className = 'status-dot running';
                statusText.textContent = 'Running';
            } else {
                statusDot.className = 'status-dot stopped';
                statusText.textContent = 'Stopped';
            }
        }
    }

    simulateCursorConversation() {
        const conversations = [
            {
                user: "Create a multi-agent chess AI system that can train itself through self-play and improve over time.",
                assistant: "I'll help you create a comprehensive multi-agent chess AI system. Let me start by setting up the basic structure with a chess engine, AI agents, and training framework."
            },
            {
                user: "The chess engine needs to support move validation, game state management, and position evaluation.",
                assistant: "Perfect! I'll implement a robust chess engine with FEN notation support, move validation, and position evaluation using minimax with alpha-beta pruning."
            },
            {
                user: "Add machine learning capabilities for the AI agents to learn from their games.",
                assistant: "I'll integrate TensorFlow.js for neural network training, implement experience replay, and create a reward system based on game outcomes and position evaluation."
            },
            {
                user: "The system should automatically run tests and fix any issues that arise.",
                assistant: "I'll set up comprehensive test suites and integrate the auto-accept functionality to automatically apply fixes and improvements until all tests pass."
            }
        ];

        let conversationIndex = 0;
        const updateConversation = () => {
            if (conversationIndex < conversations.length) {
                const conv = conversations[conversationIndex];
                this.updateCursorMessage('user', conv.user);
                setTimeout(() => {
                    this.updateCursorMessage('assistant', conv.assistant);
                    conversationIndex++;
                    if (conversationIndex < conversations.length) {
                        setTimeout(updateConversation, 3000);
                    }
                }, 2000);
            }
        };

        setTimeout(updateConversation, 1000);
    }

    updateCursorMessage(type, message) {
        const cursorInterface = document.querySelector('.cursor-interface');
        if (!cursorInterface) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `cursor-message ${type}`;
        messageDiv.innerHTML = `<strong>${type === 'user' ? 'User' : 'Assistant'}:</strong> ${message}`;
        cursorInterface.appendChild(messageDiv);
        cursorInterface.scrollTop = cursorInterface.scrollHeight;
    }

    updateAgentConversation(agent, message) {
        const conversation = document.getElementById('agentConversation');
        if (!conversation) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `agent-message ${agent}`;
        messageDiv.innerHTML = `<strong>${agent.toUpperCase()}:</strong> ${message}`;
        conversation.appendChild(messageDiv);
        conversation.scrollTop = conversation.scrollHeight;
    }

    runInitialTests() {
        this.testResults = [
            { name: 'Chess board initialization', status: 'failing', message: 'Board not properly initialized' },
            { name: 'Move validation', status: 'failing', message: 'Move validation logic incomplete' },
            { name: 'AI agent creation', status: 'failing', message: 'AI agents not properly configured' },
            { name: 'Self-play training', status: 'failing', message: 'Training loop not implemented' },
            { name: 'Performance evaluation', status: 'failing', message: 'Evaluation metrics missing' }
        ];

        this.updateTestResults();
        this.simulateAutoFix();
    }

    updateTestResults() {
        const testResults = document.getElementById('testResults');
        if (!testResults) return;
        
        testResults.innerHTML = '';

        this.testResults.forEach(test => {
            const testItem = document.createElement('div');
            testItem.className = `test-item ${test.status}`;
            testItem.innerHTML = `
                <span class="test-status">${test.status === 'passing' ? '✅' : '❌'}</span>
                <span>${test.name}</span>
            `;
            testResults.appendChild(testItem);
        });

        // Update progress bar
        const passingTests = this.testResults.filter(t => t.status === 'passing').length;
        const totalTests = this.testResults.length;
        const progress = (passingTests / totalTests) * 100;
        
        const progressBar = document.getElementById('testProgress');
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
    }

    simulateAutoFix() {
        // Simulate automatic fixing of tests
        let testIndex = 0;
        const fixTest = () => {
            if (testIndex < this.testResults.length) {
                const test = this.testResults[testIndex];
                
                // Simulate fixing the test
                this.addTerminalOutput(`$ npm test -- --testNamePattern="${test.name}"`);
                this.addTerminalOutput(`⚠ Fixing ${test.name}...`, 'warning');
                
                setTimeout(() => {
                    test.status = 'passing';
                    test.message = 'Fixed automatically';
                    this.updateTestResults();
                    this.updateAgentConversation('agent1', `Fixed ${test.name} - implementing ${this.getFixDescription(test.name)}`);
                    this.simulateFileChange();
                    testIndex++;
                    
                    if (testIndex < this.testResults.length) {
                        setTimeout(fixTest, 2000);
                    } else {
                        this.addTerminalOutput('✅ All tests passing!', 'success');
                        this.startTraining();
                    }
                }, 1500);
            }
        };

        setTimeout(fixTest, 1000);
    }

    getFixDescription(testName) {
        const fixes = {
            'Chess board initialization': 'proper board setup with piece placement',
            'Move validation': 'comprehensive move validation logic',
            'AI agent creation': 'neural network architecture and training setup',
            'Self-play training': 'reinforcement learning training loop',
            'Performance evaluation': 'ELO rating system and performance metrics'
        };
        return fixes[testName] || 'necessary improvements';
    }

    simulateFileChange() {
        // Simulate file changes being made
        const fileTree = document.getElementById('fileTree');
        if (!fileTree) return;
        
        const files = fileTree.querySelectorAll('.file-item');
        
        files.forEach(file => {
            if (file.textContent.includes('.js')) {
                file.classList.add('modified');
                setTimeout(() => {
                    file.classList.remove('modified');
                }, 2000);
            }
        });
    }

    addTerminalOutput(text, type = 'normal') {
        const terminal = document.getElementById('terminal');
        if (!terminal) return;
        
        const line = document.createElement('div');
        line.className = `terminal-line ${type}`;
        line.textContent = text;
        terminal.appendChild(line);
        terminal.scrollTop = terminal.scrollHeight;
    }

    startTraining() {
        this.isTraining = true;
        this.updateGameState();
        this.updateAgentConversation('system', 'Starting multi-agent training...');
        
        // Simulate training process
        this.simulateTraining();
    }

    simulateTraining() {
        let epoch = 0;
        const maxEpochs = 10;
        
        const trainEpoch = () => {
            if (epoch < maxEpochs) {
                epoch++;
                const trainingEpochsElement = document.getElementById('trainingEpochs');
                if (trainingEpochsElement) {
                    trainingEpochsElement.textContent = epoch;
                }
                
                // Simulate games between agents
                this.simulateAgentGames();
                
                // Update training status
                const trainingStatus = document.getElementById('trainingStatus');
                const nextAction = document.getElementById('nextAction');
                
                if (trainingStatus) {
                    trainingStatus.textContent = `Training Epoch ${epoch}/${maxEpochs}`;
                }
                if (nextAction) {
                    nextAction.textContent = 'Running self-play games...';
                }
                
                setTimeout(trainEpoch, 3000);
            } else {
                this.completeTraining();
            }
        };

        trainEpoch();
    }

    simulateAgentGames() {
        // Simulate games between different agents
        const games = Math.floor(Math.random() * 3) + 1;
        
        for (let i = 0; i < games; i++) {
            const agent1 = this.agents[Math.floor(Math.random() * this.agents.length)];
            const agent2 = this.agents[Math.floor(Math.random() * this.agents.length)];
            
            if (agent1.id !== agent2.id) {
                this.simulateGame(agent1, agent2);
            }
        }
    }

    simulateGame(agent1, agent2) {
        const winner = Math.random() < 0.5 ? agent1 : agent2;
        const loser = winner === agent1 ? agent2 : agent1;
        
        winner.wins++;
        loser.losses++;
        
        // Update ELO ratings
        winner.elo += 10;
        loser.elo -= 10;
        
        this.updateAgentConversation(winner.id, `Won game against ${loser.name} (${winner.elo} ELO)`);
        
        // Update metrics
        this.updateMetrics();
    }

    updateMetrics() {
        const totalWins = this.agents.reduce((sum, agent) => sum + agent.wins, 0);
        const totalGames = totalWins + this.agents.reduce((sum, agent) => sum + agent.losses, 0);
        
        const gamesPlayedElement = document.getElementById('gamesPlayed');
        const winsElement = document.getElementById('wins');
        const aiWinsElement = document.getElementById('aiWins');
        
        if (gamesPlayedElement) {
            gamesPlayedElement.textContent = totalGames;
        }
        if (winsElement) {
            winsElement.textContent = totalWins;
        }
        if (aiWinsElement) {
            aiWinsElement.textContent = totalWins;
        }
        
        // Calculate improvement rate
        const avgElo = this.agents.reduce((sum, agent) => sum + agent.elo, 0) / this.agents.length;
        const improvementRate = ((avgElo - 1200) / 1200 * 100).toFixed(1);
        const improvementRateElement = document.getElementById('improvementRate');
        
        if (improvementRateElement) {
            improvementRateElement.textContent = `${improvementRate}%`;
        }
    }

    completeTraining() {
        this.isTraining = false;
        this.updateGameState();
        this.updateAgentConversation('system', 'Training completed! All agents have improved significantly.');
        
        const trainingStatus = document.getElementById('trainingStatus');
        const nextAction = document.getElementById('nextAction');
        
        if (trainingStatus) {
            trainingStatus.textContent = 'Completed';
        }
        if (nextAction) {
            nextAction.textContent = 'Ready for new games';
        }
        
        this.addTerminalOutput('🎉 Training completed successfully!', 'success');
        this.addTerminalOutput('All agents are now ready for competitive play.', 'success');
    }

    setupEventListeners() {
        // Auto-accept controls
        const startAutoAccept = document.getElementById('startAutoAccept');
        const stopAutoAccept = document.getElementById('stopAutoAccept');
        const toggleDebug = document.getElementById('toggleDebug');
        
        if (startAutoAccept) {
            startAutoAccept.addEventListener('click', () => {
                this.isAutoAccepting = true;
                if (typeof globalThis.simpleAccept !== 'undefined') {
                    globalThis.simpleAccept.start();
                }
                this.updateAutoAcceptStatus();
            });
        }

        if (stopAutoAccept) {
            stopAutoAccept.addEventListener('click', () => {
                this.isAutoAccepting = false;
                if (typeof globalThis.simpleAccept !== 'undefined') {
                    globalThis.simpleAccept.stop();
                }
                this.updateAutoAcceptStatus();
            });
        }

        if (toggleDebug) {
            toggleDebug.addEventListener('click', () => {
                if (typeof globalThis.toggleDebug !== 'undefined') {
                    globalThis.toggleDebug();
                }
            });
        }

        // Test controls
        const runTests = document.getElementById('runTests');
        const autoFix = document.getElementById('autoFix');
        const resetTests = document.getElementById('resetTests');
        
        if (runTests) {
            runTests.addEventListener('click', () => {
                this.runInitialTests();
            });
        }

        if (autoFix) {
            autoFix.addEventListener('click', () => {
                this.simulateAutoFix();
            });
        }

        if (resetTests) {
            resetTests.addEventListener('click', () => {
                this.testResults.forEach(test => {
                    test.status = 'failing';
                });
                this.updateTestResults();
            });
        }
    }
}

// Initialize the demo when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.chessDemo = new YOLOChessAgent();
    
    // Update auto-accept stats periodically
    setInterval(() => {
        if (typeof globalThis.simpleAccept !== 'undefined') {
            const status = globalThis.simpleAccept.status();
            const totalClicksElement = document.getElementById('totalClicks');
            
            if (totalClicksElement) {
                totalClicksElement.textContent = status.totalClicks || 0;
            }
            
            if (globalThis.simpleAccept.roiTracking) {
                const timeSaved = globalThis.simpleAccept.formatTimeDuration(globalThis.simpleAccept.roiTracking.totalTimeSaved);
                const timeSavedElement = document.getElementById('timeSaved');
                
                if (timeSavedElement) {
                    timeSavedElement.textContent = timeSaved;
                }
            }
            
            if (globalThis.simpleAccept.analytics) {
                const filesModifiedElement = document.getElementById('filesModified');
                
                if (filesModifiedElement) {
                    filesModifiedElement.textContent = globalThis.simpleAccept.analytics.files.size || 0;
                }
            }
        }
    }, 1000);
});

// Export for global access
window.YOLOChessAgent = YOLOChessAgent;
