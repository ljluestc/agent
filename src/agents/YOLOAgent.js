const { Chess } = require('chess.js');
const tf = require('@tensorflow/tfjs-node');

class YOLOAgent {
    constructor(name, type = 'yolo') {
        this.id = this.generateId();
        this.name = name;
        this.type = type;
        this.status = 'initializing';
        this.wins = 0;
        this.losses = 0;
        this.draws = 0;
        this.model = null;
        this.trainingData = [];
        this.conversationHistory = [];
        this.cursorInterface = null;
        
        this.initializeModel();
    }

    generateId() {
        return 'agent_' + Math.random().toString(36).substr(2, 9);
    }

    async initializeModel() {
        try {
            // Initialize a simple neural network for chess position evaluation
            this.model = tf.sequential({
                layers: [
                    tf.layers.dense({ inputShape: [768], units: 512, activation: 'relu' }),
                    tf.layers.dropout({ rate: 0.3 }),
                    tf.layers.dense({ units: 256, activation: 'relu' }),
                    tf.layers.dropout({ rate: 0.3 }),
                    tf.layers.dense({ units: 128, activation: 'relu' }),
                    tf.layers.dense({ units: 64, activation: 'relu' }),
                    tf.layers.dense({ units: 1, activation: 'sigmoid' })
                ]
            });

            this.model.compile({
                optimizer: 'adam',
                loss: 'binaryCrossentropy',
                metrics: ['accuracy']
            });

            this.status = 'ready';
            console.log(`✅ ${this.name} model initialized`);
        } catch (error) {
            console.error(`❌ Failed to initialize model for ${this.name}:`, error);
            this.status = 'error';
        }
    }

    async think(position, game) {
        try {
            // Convert chess position to input vector
            const inputVector = this.positionToVector(position, game);
            
            // Get model prediction
            const prediction = this.model.predict(tf.tensor2d([inputVector]));
            const score = await prediction.data();
            
            // Generate move using YOLO approach (You Only Look Once)
            const moves = game.moves();
            const moveScores = [];
            
            for (const move of moves) {
                const testGame = new Chess(position);
                testGame.move(move);
                const testVector = this.positionToVector(testGame.fen(), testGame);
                const testPrediction = this.model.predict(tf.tensor2d([testVector]));
                const testScore = await testPrediction.data();
                moveScores.push({ move, score: testScore[0] });
            }
            
            // Sort by score and return best move
            moveScores.sort((a, b) => b.score - a.score);
            const bestMove = moveScores[0].move;
            
            // Log thinking process
            this.logThinking(position, bestMove, moveScores[0].score);
            
            return bestMove;
        } catch (error) {
            console.error(`❌ Error in ${this.name} thinking:`, error);
            // Fallback to random move
            const moves = game.moves();
            return moves[Math.floor(Math.random() * moves.length)];
        }
    }

    positionToVector(fen, game) {
        // Convert FEN to 768-dimensional vector
        const vector = new Array(768).fill(0);
        const board = game.board();
        
        // Piece encoding (6 pieces * 2 colors * 64 squares = 768)
        const pieceMap = {
            'p': 0, 'r': 1, 'n': 2, 'b': 3, 'q': 4, 'k': 5,
            'P': 6, 'R': 7, 'N': 8, 'B': 9, 'Q': 10, 'K': 11
        };
        
        let index = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece) {
                    const pieceIndex = pieceMap[piece.type + piece.color];
                    if (pieceIndex !== undefined) {
                        vector[index * 64 + row * 8 + col] = 1;
                    }
                }
                index++;
            }
        }
        
        return vector;
    }

    async learnFromGame(gameHistory, result) {
        try {
            // Convert game history to training data
            const trainingExamples = [];
            
            for (let i = 0; i < gameHistory.length; i++) {
                const position = gameHistory[i];
                const inputVector = this.positionToVector(position.fen, position.game);
                
                // Determine target value based on game result and position
                let target = 0.5; // Draw
                if (result === 'win') {
                    target = position.game.turn() === 'w' ? 1.0 : 0.0;
                } else if (result === 'loss') {
                    target = position.game.turn() === 'w' ? 0.0 : 1.0;
                }
                
                trainingExamples.push({
                    input: inputVector,
                    target: target
                });
            }
            
            // Add to training data
            this.trainingData.push(...trainingExamples);
            
            // Keep only last 1000 examples to prevent memory issues
            if (this.trainingData.length > 1000) {
                this.trainingData = this.trainingData.slice(-1000);
            }
            
            // Train model if we have enough data
            if (this.trainingData.length >= 10) {
                await this.trainModel();
            }
            
        } catch (error) {
            console.error(`❌ Error learning from game:`, error);
        }
    }

    async trainModel() {
        try {
            if (this.trainingData.length < 10) return;
            
            const inputs = this.trainingData.map(example => example.input);
            const targets = this.trainingData.map(example => example.target);
            
            const inputTensor = tf.tensor2d(inputs);
            const targetTensor = tf.tensor2d(targets, [targets.length, 1]);
            
            await this.model.fit(inputTensor, targetTensor, {
                epochs: 10,
                batchSize: 32,
                validationSplit: 0.2,
                verbose: 0
            });
            
            // Clean up tensors
            inputTensor.dispose();
            targetTensor.dispose();
            
            console.log(`🧠 ${this.name} model trained with ${this.trainingData.length} examples`);
            
        } catch (error) {
            console.error(`❌ Error training model:`, error);
        }
    }

    async talkToSelf(position, game) {
        try {
            // Generate self-conversation about the position
            const conversation = {
                timestamp: new Date(),
                position: position,
                thoughts: [],
                analysis: '',
                move: null
            };
            
            // Analyze position
            const moves = game.moves();
            const material = this.evaluateMaterial(game);
            const kingSafety = this.evaluateKingSafety(game);
            const centerControl = this.evaluateCenterControl(game);
            
            conversation.thoughts.push(`I see ${moves.length} possible moves`);
            conversation.thoughts.push(`Material balance: ${material > 0 ? '+' : ''}${material}`);
            conversation.thoughts.push(`King safety: ${kingSafety}`);
            conversation.thoughts.push(`Center control: ${centerControl}`);
            
            // Generate analysis
            conversation.analysis = this.generateAnalysis(position, game, material, kingSafety, centerControl);
            
            // Think about best move
            const bestMove = await this.think(position, game);
            conversation.move = bestMove;
            
            // Add to conversation history
            this.conversationHistory.push(conversation);
            
            // Keep only last 50 conversations
            if (this.conversationHistory.length > 50) {
                this.conversationHistory = this.conversationHistory.slice(-50);
            }
            
            return conversation;
            
        } catch (error) {
            console.error(`❌ Error in self-conversation:`, error);
            return null;
        }
    }

    evaluateMaterial(game) {
        const pieceValues = { 'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0 };
        let material = 0;
        
        const board = game.board();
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

    evaluateKingSafety(game) {
        const board = game.board();
        const turn = game.turn();
        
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

    evaluateCenterControl(game) {
        const centerSquares = ['d4', 'd5', 'e4', 'e5'];
        let control = 0;
        
        for (const square of centerSquares) {
            const piece = game.get(square);
            if (piece) {
                control += piece.color === 'w' ? 1 : -1;
            }
        }
        
        return control;
    }

    generateAnalysis(position, game, material, kingSafety, centerControl) {
        const analyses = [
            `Position analysis: Material ${material > 0 ? 'advantage' : material < 0 ? 'disadvantage' : 'equal'}`,
            `King safety is ${kingSafety > 3 ? 'good' : kingSafety > 1 ? 'moderate' : 'poor'}`,
            `Center control is ${centerControl > 0 ? 'favorable' : centerControl < 0 ? 'unfavorable' : 'neutral'}`,
            `Looking for tactical opportunities...`,
            `Considering positional factors...`,
            `Evaluating candidate moves...`
        ];
        
        return analyses[Math.floor(Math.random() * analyses.length)];
    }

    logThinking(position, move, score) {
        console.log(`🤔 ${this.name} thinking: ${move} (score: ${score.toFixed(3)})`);
    }

    updateStats(result) {
        if (result === 'win') this.wins++;
        else if (result === 'loss') this.losses++;
        else this.draws++;
    }

    getStats() {
        return {
            id: this.id,
            name: this.name,
            type: this.type,
            status: this.status,
            wins: this.wins,
            losses: this.losses,
            draws: this.draws,
            totalGames: this.wins + this.losses + this.draws,
            winRate: this.wins / Math.max(1, this.wins + this.losses + this.draws)
        };
    }
}

module.exports = YOLOAgent;
