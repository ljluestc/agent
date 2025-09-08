const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

class CursorInterface {
    constructor() {
        this.browser = null;
        this.page = null;
        this.isInitialized = false;
        this.autoClicker = null;
        this.testRunner = null;
    }

    async initialize() {
        try {
            console.log('🚀 Initializing Cursor interface...');
            
            // Launch browser
            this.browser = await puppeteer.launch({
                headless: false,
                defaultViewport: null,
                args: [
                    '--start-maximized',
                    '--disable-web-security',
                    '--disable-features=VizDisplayCompositor'
                ]
            });

            // Create new page
            this.page = await this.browser.newPage();
            
            // Set up auto-clicker
            this.autoClicker = new (require('../automation/AutoClicker'))();
            this.testRunner = new (require('../testing/TestRunner'))();
            
            // Navigate to Cursor
            await this.page.goto('https://cursor.sh', { waitUntil: 'networkidle2' });
            
            this.isInitialized = true;
            console.log('✅ Cursor interface initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize Cursor interface:', error);
            throw error;
        }
    }

    async initializeAgent(agent) {
        try {
            if (!this.isInitialized) {
                await this.initialize();
            }

            console.log(`🤖 Initializing agent ${agent.name} with Cursor...`);
            
            // Create agent workspace
            const workspacePath = path.join(__dirname, '../../workspaces', agent.id);
            await fs.mkdir(workspacePath, { recursive: true });
            
            // Create agent files
            await this.createAgentFiles(agent, workspacePath);
            
            // Open workspace in Cursor
            await this.openWorkspace(workspacePath);
            
            // Set up auto-clicking for tests
            await this.setupAutoClicking();
            
            console.log(`✅ Agent ${agent.name} initialized with Cursor`);
            
        } catch (error) {
            console.error(`❌ Failed to initialize agent ${agent.name}:`, error);
            throw error;
        }
    }

    async createAgentFiles(agent, workspacePath) {
        // Create main agent file
        const agentCode = this.generateAgentCode(agent);
        await fs.writeFile(path.join(workspacePath, 'agent.js'), agentCode);
        
        // Create test file
        const testCode = this.generateTestCode(agent);
        await fs.writeFile(path.join(workspacePath, 'agent.test.js'), testCode);
        
        // Create package.json
        const packageJson = this.generatePackageJson(agent);
        await fs.writeFile(path.join(workspacePath, 'package.json'), packageJson);
        
        // Create README
        const readme = this.generateReadme(agent);
        await fs.writeFile(path.join(workspacePath, 'README.md'), readme);
    }

    generateAgentCode(agent) {
        return `// ${agent.name} - YOLO Chess Agent
const { Chess } = require('chess.js');
const tf = require('@tensorflow/tfjs-node');

class ${agent.name.replace(/[^a-zA-Z0-9]/g, '')}Agent {
    constructor() {
        this.name = '${agent.name}';
        this.model = null;
        this.trainingData = [];
        this.initializeModel();
    }

    async initializeModel() {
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
    }

    async think(position, game) {
        const inputVector = this.positionToVector(position, game);
        const prediction = this.model.predict(tf.tensor2d([inputVector]));
        const score = await prediction.data();
        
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
        
        moveScores.sort((a, b) => b.score - a.score);
        return moveScores[0].move;
    }

    positionToVector(fen, game) {
        const vector = new Array(768).fill(0);
        const board = game.board();
        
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
        const trainingExamples = [];
        
        for (let i = 0; i < gameHistory.length; i++) {
            const position = gameHistory[i];
            const inputVector = this.positionToVector(position.fen, position.game);
            
            let target = 0.5;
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
        
        this.trainingData.push(...trainingExamples);
        
        if (this.trainingData.length > 1000) {
            this.trainingData = this.trainingData.slice(-1000);
        }
        
        if (this.trainingData.length >= 10) {
            await this.trainModel();
        }
    }

    async trainModel() {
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
        
        inputTensor.dispose();
        targetTensor.dispose();
    }
}

module.exports = ${agent.name.replace(/[^a-zA-Z0-9]/g, '')}Agent;
`;
    }

    generateTestCode(agent) {
        return `// Tests for ${agent.name}
const { Chess } = require('chess.js');
const Agent = require('./agent');

describe('${agent.name} Agent', () => {
    let agent;
    let game;

    beforeEach(() => {
        agent = new Agent();
        game = new Chess();
    });

    test('should initialize model', async () => {
        expect(agent.model).toBeDefined();
        expect(agent.trainingData).toEqual([]);
    });

    test('should convert position to vector', () => {
        const vector = agent.positionToVector(game.fen(), game);
        expect(vector).toHaveLength(768);
        expect(vector.every(v => v === 0 || v === 1)).toBe(true);
    });

    test('should make valid moves', async () => {
        const move = await agent.think(game.fen(), game);
        expect(typeof move).toBe('string');
        expect(game.moves()).toContain(move);
    });

    test('should learn from game', async () => {
        const initialDataLength = agent.trainingData.length;
        await agent.learnFromGame([{ fen: game.fen(), game }], 'win');
        expect(agent.trainingData.length).toBeGreaterThan(initialDataLength);
    });

    test('should train model with enough data', async () => {
        // Add training data
        for (let i = 0; i < 20; i++) {
            await agent.learnFromGame([{ fen: game.fen(), game }], 'win');
        }
        
        // Model should be trained
        expect(agent.trainingData.length).toBeGreaterThan(10);
    });
});
`;
    }

    generatePackageJson(agent) {
        return `{
  "name": "${agent.name.toLowerCase().replace(/[^a-zA-Z0-9]/g, '-')}-agent",
  "version": "1.0.0",
  "description": "YOLO Chess Agent - ${agent.name}",
  "main": "agent.js",
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "start": "node agent.js"
  },
  "dependencies": {
    "chess.js": "^1.0.0-beta.6",
    "@tensorflow/tfjs-node": "^4.10.0"
  },
  "devDependencies": {
    "jest": "^29.7.0"
  },
  "keywords": ["chess", "ai", "yolo", "agent"],
  "author": "YOLO Agent Demo",
  "license": "MIT"
}`;
    }

    generateReadme(agent) {
        return `# ${agent.name} - YOLO Chess Agent

This is an autonomous chess agent that uses the YOLO (You Only Look Once) approach for move selection.

## Features

- Neural network-based position evaluation
- Self-learning from game outcomes
- Real-time move generation
- Integration with Cursor IDE

## Usage

\`\`\`bash
npm install
npm test
npm start
\`\`\`

## Architecture

The agent uses a deep neural network to evaluate chess positions and select moves. It learns from each game to improve its performance over time.

## Testing

Run the test suite to verify the agent's functionality:

\`\`\`bash
npm test
\`\`\`
`;
    }

    async openWorkspace(workspacePath) {
        try {
            // Open workspace in Cursor
            await this.page.goto(`file://${workspacePath}`);
            
            // Wait for Cursor to load
            await this.page.waitForTimeout(3000);
            
            console.log(`📁 Opened workspace: ${workspacePath}`);
            
        } catch (error) {
            console.error('❌ Failed to open workspace:', error);
            throw error;
        }
    }

    async setupAutoClicking() {
        try {
            // Inject auto-clicker script
            await this.page.evaluateOnNewDocument(() => {
                // Auto-clicker for Cursor interface
                window.autoClicker = {
                    clickAccept: () => {
                        const acceptButtons = document.querySelectorAll('[data-testid="accept"], .accept-button, [aria-label*="accept"]');
                        acceptButtons.forEach(btn => {
                            if (btn.offsetParent !== null) {
                                btn.click();
                            }
                        });
                    },
                    clickRun: () => {
                        const runButtons = document.querySelectorAll('[data-testid="run"], .run-button, [aria-label*="run"]');
                        runButtons.forEach(btn => {
                            if (btn.offsetParent !== null) {
                                btn.click();
                            }
                        });
                    },
                    clickSkip: () => {
                        const skipButtons = document.querySelectorAll('[data-testid="skip"], .skip-button, [aria-label*="skip"]');
                        skipButtons.forEach(btn => {
                            if (btn.offsetParent !== null) {
                                btn.click();
                            }
                        });
                    },
                    openTerminal: () => {
                        const terminalButtons = document.querySelectorAll('[data-testid="terminal"], .terminal-button, [aria-label*="terminal"]');
                        terminalButtons.forEach(btn => {
                            if (btn.offsetParent !== null) {
                                btn.click();
                            }
                        });
                    }
                };
            });
            
            console.log('✅ Auto-clicker setup complete');
            
        } catch (error) {
            console.error('❌ Failed to setup auto-clicking:', error);
        }
    }

    async executeCommand(command, args = []) {
        try {
            if (!this.isInitialized) {
                await this.initialize();
            }

            switch (command) {
                case 'runTests':
                    return await this.runTests();
                case 'clickAccept':
                    return await this.clickAccept();
                case 'clickRun':
                    return await this.clickRun();
                case 'clickSkip':
                    return await this.clickSkip();
                case 'openTerminal':
                    return await this.openTerminal();
                case 'generateCode':
                    return await this.generateCode(args[0]);
                default:
                    throw new Error(`Unknown command: ${command}`);
            }
            
        } catch (error) {
            console.error(`❌ Error executing command ${command}:`, error);
            throw error;
        }
    }

    async runTests() {
        try {
            // Click run tests button
            await this.page.evaluate(() => {
                window.autoClicker.clickRun();
            });
            
            // Wait for tests to complete
            await this.page.waitForTimeout(5000);
            
            // Check for test results
            const results = await this.page.evaluate(() => {
                const testResults = document.querySelectorAll('.test-result, [data-testid="test-result"]');
                return Array.from(testResults).map(result => ({
                    name: result.textContent,
                    status: result.className.includes('pass') ? 'pass' : 'fail'
                }));
            });
            
            return { success: true, results };
            
        } catch (error) {
            console.error('❌ Error running tests:', error);
            throw error;
        }
    }

    async clickAccept() {
        try {
            await this.page.evaluate(() => {
                window.autoClicker.clickAccept();
            });
            return { success: true, action: 'accept' };
        } catch (error) {
            console.error('❌ Error clicking accept:', error);
            throw error;
        }
    }

    async clickRun() {
        try {
            await this.page.evaluate(() => {
                window.autoClicker.clickRun();
            });
            return { success: true, action: 'run' };
        } catch (error) {
            console.error('❌ Error clicking run:', error);
            throw error;
        }
    }

    async clickSkip() {
        try {
            await this.page.evaluate(() => {
                window.autoClicker.clickSkip();
            });
            return { success: true, action: 'skip' };
        } catch (error) {
            console.error('❌ Error clicking skip:', error);
            throw error;
        }
    }

    async openTerminal() {
        try {
            await this.page.evaluate(() => {
                window.autoClicker.openTerminal();
            });
            return { success: true, action: 'terminal' };
        } catch (error) {
            console.error('❌ Error opening terminal:', error);
            throw error;
        }
    }

    async generateCode(prompt) {
        try {
            // This would integrate with Cursor's AI code generation
            // For now, we'll simulate it
            const code = `// Generated code for: ${prompt}
// This is a placeholder for Cursor AI integration
console.log('Generated code for: ${prompt}');`;
            
            return { success: true, code };
            
        } catch (error) {
            console.error('❌ Error generating code:', error);
            throw error;
        }
    }

    async cleanup() {
        try {
            if (this.browser) {
                await this.browser.close();
            }
            this.isInitialized = false;
            console.log('✅ Cursor interface cleaned up');
        } catch (error) {
            console.error('❌ Error cleaning up Cursor interface:', error);
        }
    }
}

module.exports = CursorInterface;
