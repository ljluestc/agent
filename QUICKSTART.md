# 🚀 Quick Start Guide

## Get Started in 30 Seconds!

### 1. Run the Full Demo
```bash
npm run demo
```
This will:
- ✅ Validate all files
- 🤖 Run YOLO agent self-improvement demo
- 🧪 Execute auto-accept testing
- 🌐 Launch web server
- ♔ Open chess AI demo
- 📊 Show performance analysis

### 2. Alternative Commands

#### Simple Demo (just start server)
```bash
npm run demo-simple
```

#### Basic Demo (minimal setup)
```bash
npm run demo-basic
```

#### YOLO Agent Only
```bash
npm run yolo-demo
```

#### Auto-Accept Testing Only
```bash
npm run auto-accept
```

#### Manual Testing
```bash
npm test
```

### 3. Open the Chess Demo
Once the server is running, open your browser to:
```
http://localhost:8000/chess-demo.html
```

### 4. What You'll See

#### Chess Board
- Interactive 8x8 chess board
- Click pieces to move them
- AI automatically makes moves
- Visual highlights for selected pieces and possible moves

#### Control Panel
- **New Game**: Start a fresh game
- **Undo Move**: Take back the last move
- **Reset**: Start over
- **Make AI Move**: Force AI to move
- **Toggle AI**: Enable/disable AI
- **Settings**: Configure options

#### Multi-Agent System
- **Move Generator Agent**: Generates possible moves
- **Position Evaluator Agent**: Evaluates board positions
- **Strategy Planner Agent**: Plans long-term strategy
- **Test Runner Agent**: Manages test execution

#### Auto-Accept Testing
- Real-time test status indicator
- Progress bar showing test completion
- Automatic problem detection and fixing
- Performance metrics tracking

### 5. Features to Try

#### Play Chess
1. Click on a piece to select it
2. Click on a destination square to move
3. Watch the AI respond with intelligent moves
4. Use "Undo Move" to take back moves

#### Monitor Testing
1. Click "Start Auto-Accept" to begin continuous testing
2. Watch the test indicator change color (green = passing, red = failing)
3. Observe the progress bar fill up as tests complete
4. Check the log panel for detailed test results

#### Adjust Settings
1. Click "Settings" to open the configuration panel
2. Change AI difficulty level (Beginner to Master)
3. Enable/disable auto-accept features
4. Configure multi-agent system options

#### Run Tests Manually
1. Click "Run Tests" to execute the test suite
2. Click "Benchmark" to test performance
3. Click "Export Game" to save game data

### 6. Understanding the System

#### YOLO Agent Concept
The system demonstrates a "YOLO Agent" that:
- Continuously tests itself
- Automatically fixes problems
- Improves performance over time
- Coordinates multiple specialized agents

#### Multi-Agent Architecture
- Each agent has a specific responsibility
- Agents communicate through a central hub
- Tasks are distributed intelligently
- Performance is monitored continuously

#### Auto-Accept Testing
- Tests run every 5 seconds automatically
- Failed tests trigger auto-fix attempts
- Performance metrics are tracked
- System maintains stability through continuous validation

### 7. Troubleshooting

#### Server Won't Start
```bash
# Try different port
python3 -m http.server 8001

# Check if port is in use
lsof -i :8000
```

#### Tests Failing
- Check browser console for errors
- Try refreshing the page
- Restart the server

#### AI Not Moving
- Check if AI is enabled in settings
- Look for error messages in the log
- Try clicking "Make AI Move"

### 8. Next Steps

1. **Read the full documentation**: Check `README.md`
2. **Explore the code**: Look at the JavaScript files
3. **Modify the AI**: Adjust difficulty and algorithms
4. **Add features**: Extend the multi-agent system
5. **Integrate with Cursor**: Use the auto-accept system in your development workflow

### 9. Available Scripts

| Command | Description |
|---------|-------------|
| `npm run demo` | Full demo with all features |
| `npm run demo-simple` | Simple server start |
| `npm run demo-basic` | Basic server + browser open |
| `npm run yolo-demo` | YOLO agent demo only |
| `npm run auto-accept` | Auto-accept testing only |
| `npm test` | Run test suite |
| `npm start` | Start web server |
| `npm run chess` | Open chess demo |

### 10. Support

- Check the browser console for error messages
- Review the log panel in the chess demo
- Read the full README.md for detailed documentation
- Check the package.json for all available commands

---

**🎮 Happy Chess Playing! ♔♛♜♝♞♟**
