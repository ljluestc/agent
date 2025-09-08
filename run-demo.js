#!/usr/bin/env node

/**
 * Demo Runner for Chess AI Multi-Agent System
 * Demonstrates the auto-accept testing functionality
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Chess AI Multi-Agent Demo...\n');

// Check if all required files exist
const requiredFiles = [
    'chess-demo.html',
    'chess-engine.js',
    'multi-agent-system.js',
    'auto-accept-integration.js',
    'chess-demo.js',
    'test.js'
];

console.log('📋 Checking required files...');
let allFilesExist = true;

requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`✅ ${file} - Found`);
    } else {
        console.log(`❌ ${file} - Missing`);
        allFilesExist = false;
    }
});

if (!allFilesExist) {
    console.log('\n❌ Some required files are missing. Please ensure all files are present.');
    process.exit(1);
}

console.log('\n🎯 All required files found!');

// Start the demo
console.log('\n🌐 Starting web server...');
console.log('📱 Open your browser and navigate to: http://localhost:8000/chess-demo.html');
console.log('🎮 Enjoy playing chess with the multi-agent AI system!');
console.log('\n📊 Features available:');
console.log('   • Advanced chess AI with multi-agent coordination');
console.log('   • Auto-accept testing with continuous validation');
console.log('   • Real-time performance monitoring');
console.log('   • Interactive web interface');
console.log('   • Configurable AI difficulty levels');
console.log('   • Game export and analysis');

console.log('\n🛠️  Available commands:');
console.log('   • npm start     - Start the web server');
console.log('   • npm run demo  - Start server and open demo');
console.log('   • npm test      - Run test suite');
console.log('   • npm run auto-accept - Run auto-accept testing');

console.log('\n🎉 Demo is ready to run!');
console.log('   Press Ctrl+C to stop the server when done.\n');

// Start the HTTP server
const { spawn } = require('child_process');

const server = spawn('python3', ['-m', 'http.server', '8000'], {
    stdio: 'inherit',
    shell: true
});

server.on('error', (err) => {
    console.error('❌ Failed to start server:', err.message);
    console.log('💡 Try running: python3 -m http.server 8000');
    process.exit(1);
});

server.on('close', (code) => {
    console.log(`\n🛑 Server stopped with code ${code}`);
});

// Handle process termination
process.on('SIGINT', () => {
    console.log('\n🛑 Stopping server...');
    server.kill('SIGINT');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Stopping server...');
    server.kill('SIGTERM');
    process.exit(0);
});
