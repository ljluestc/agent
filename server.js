const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

const ChessGame = require('./src/chess/ChessGame');
const YOLOAgent = require('./src/agents/YOLOAgent');
const CursorInterface = require('./src/cursor/CursorInterface');
const TestRunner = require('./src/testing/TestRunner');
const AutoClicker = require('./src/automation/AutoClicker');

class YOLOChessDemo {
    constructor() {
        this.app = express();
        this.server = http.createServer(this.app);
        this.io = socketIo(this.server, {
            cors: {
                origin: "*",
                methods: ["GET", "POST"]
            }
        });
        
        this.port = process.env.PORT || 3000;
        this.agents = new Map();
        this.games = new Map();
        this.cursorInterface = new CursorInterface();
        this.testRunner = new TestRunner();
        this.autoClicker = new AutoClicker();
        
        this.setupMiddleware();
        this.setupRoutes();
        this.setupSocketHandlers();
        this.initializeDemo();
    }

    setupMiddleware() {
        this.app.use(helmet());
        this.app.use(compression());
        this.app.use(morgan('combined'));
        this.app.use(cors());
        this.app.use(express.json({ limit: '50mb' }));
        this.app.use(express.urlencoded({ extended: true, limit: '50mb' }));
        this.app.use(express.static(path.join(__dirname, 'public')));
    }

    setupRoutes() {
        // Main demo page
        this.app.get('/', (req, res) => {
            res.sendFile(path.join(__dirname, 'public', 'index.html'));
        });

        // API Routes
        this.app.get('/api/agents', (req, res) => {
            res.json(Array.from(this.agents.entries()).map(([id, agent]) => ({
                id,
                name: agent.name,
                status: agent.status,
                wins: agent.wins,
                losses: agent.losses,
                draws: agent.draws
            })));
        });

        this.app.get('/api/games', (req, res) => {
            res.json(Array.from(this.games.entries()).map(([id, game]) => ({
                id,
                status: game.status,
                moves: game.moves,
                winner: game.winner,
                createdAt: game.createdAt
            })));
        });

        this.app.post('/api/agents/create', async (req, res) => {
            try {
                const { name, type = 'yolo' } = req.body;
                const agent = new YOLOAgent(name, type);
                this.agents.set(agent.id, agent);
                
                // Initialize with Cursor
                await this.cursorInterface.initializeAgent(agent);
                
                res.json({ success: true, agent: { id: agent.id, name: agent.name } });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        this.app.post('/api/games/create', async (req, res) => {
            try {
                const { agent1Id, agent2Id } = req.body;
                const agent1 = this.agents.get(agent1Id);
                const agent2 = this.agents.get(agent2Id);
                
                if (!agent1 || !agent2) {
                    return res.status(400).json({ error: 'Invalid agent IDs' });
                }

                const game = new ChessGame(agent1, agent2);
                this.games.set(game.id, game);
                
                res.json({ success: true, game: { id: game.id } });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        this.app.post('/api/games/:gameId/move', async (req, res) => {
            try {
                const { gameId } = req.params;
                const game = this.games.get(gameId);
                
                if (!game) {
                    return res.status(404).json({ error: 'Game not found' });
                }

                const move = await game.makeMove();
                this.io.emit('gameUpdate', { gameId, move, game: game.getState() });
                
                res.json({ success: true, move });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        this.app.post('/api/tests/run', async (req, res) => {
            try {
                const results = await this.testRunner.runAllTests();
                res.json({ success: true, results });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        this.app.post('/api/automation/click', async (req, res) => {
            try {
                const { selector, action = 'click' } = req.body;
                const result = await this.autoClicker.performAction(selector, action);
                res.json({ success: true, result });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        this.app.post('/api/cursor/command', async (req, res) => {
            try {
                const { command, args = [] } = req.body;
                const result = await this.cursorInterface.executeCommand(command, args);
                res.json({ success: true, result });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });
    }

    setupSocketHandlers() {
        this.io.on('connection', (socket) => {
            console.log('Client connected:', socket.id);

            socket.on('joinGame', (gameId) => {
                socket.join(`game-${gameId}`);
                const game = this.games.get(gameId);
                if (game) {
                    socket.emit('gameState', game.getState());
                }
            });

            socket.on('leaveGame', (gameId) => {
                socket.leave(`game-${gameId}`);
            });

            socket.on('disconnect', () => {
                console.log('Client disconnected:', socket.id);
            });
        });
    }

    async initializeDemo() {
        console.log('🎯 Initializing YOLO Chess Agent Demo...');
        
        // Create initial agents
        const agent1 = new YOLOAgent('Alpha-YOLO', 'yolo');
        const agent2 = new YOLOAgent('Beta-YOLO', 'yolo');
        
        this.agents.set(agent1.id, agent1);
        this.agents.set(agent2.id, agent2);
        
        // Initialize with Cursor
        await this.cursorInterface.initializeAgent(agent1);
        await this.cursorInterface.initializeAgent(agent2);
        
        // Create initial game
        const game = new ChessGame(agent1, agent2);
        this.games.set(game.id, game);
        
        console.log('✅ Demo initialized with 2 YOLO agents and 1 game');
        console.log(`🌐 Server running on http://localhost:${this.port}`);
    }

    start() {
        this.server.listen(this.port, () => {
            console.log(`🚀 YOLO Chess Agent Demo Server running on port ${this.port}`);
        });
    }
}

// Start the demo
const demo = new YOLOChessDemo();
demo.start();

module.exports = YOLOChessDemo;
