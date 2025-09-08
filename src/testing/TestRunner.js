const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const EventEmitter = require('events');

class TestRunner extends EventEmitter {
    constructor() {
        super();
        this.isRunning = false;
        this.testResults = [];
        this.currentTest = null;
        this.testTimeout = 30000; // 30 seconds per test
        this.retryCount = 3;
        this.autoClicker = null;
    }

    async initialize() {
        try {
            // Initialize auto-clicker for test automation
            this.autoClicker = new (require('../automation/AutoClicker'))();
            await this.autoClicker.initialize();
            
            console.log('✅ TestRunner initialized');
        } catch (error) {
            console.error('❌ Failed to initialize TestRunner:', error);
            throw error;
        }
    }

    async runAllTests() {
        try {
            if (this.isRunning) {
                console.log('⚠️ Tests already running');
                return { success: false, message: 'Tests already running' };
            }

            this.isRunning = true;
            this.testResults = [];
            
            console.log('🧪 Starting test suite...');
            this.emit('testSuiteStarted');

            // Find all test files
            const testFiles = await this.findTestFiles();
            console.log(`📁 Found ${testFiles.length} test files`);

            // Run each test file
            for (const testFile of testFiles) {
                try {
                    await this.runTestFile(testFile);
                } catch (error) {
                    console.error(`❌ Error running test file ${testFile}:`, error);
                    this.testResults.push({
                        file: testFile,
                        status: 'error',
                        error: error.message,
                        duration: 0
                    });
                }
            }

            this.isRunning = false;
            
            const summary = this.generateTestSummary();
            console.log('📊 Test suite completed:', summary);
            
            this.emit('testSuiteCompleted', { results: this.testResults, summary });
            
            return { success: true, results: this.testResults, summary };
            
        } catch (error) {
            this.isRunning = false;
            console.error('❌ Error running test suite:', error);
            throw error;
        }
    }

    async findTestFiles() {
        try {
            const testFiles = [];
            const workspaceDir = path.join(__dirname, '../../workspaces');
            
            // Check if workspace directory exists
            try {
                await fs.access(workspaceDir);
            } catch {
                console.log('📁 No workspace directory found, creating...');
                await fs.mkdir(workspaceDir, { recursive: true });
                return testFiles;
            }

            // Find all test files recursively
            const findTestFilesRecursive = async (dir) => {
                const entries = await fs.readdir(dir, { withFileTypes: true });
                
                for (const entry of entries) {
                    const fullPath = path.join(dir, entry.name);
                    
                    if (entry.isDirectory()) {
                        await findTestFilesRecursive(fullPath);
                    } else if (entry.isFile() && this.isTestFile(entry.name)) {
                        testFiles.push(fullPath);
                    }
                }
            };

            await findTestFilesRecursive(workspaceDir);
            return testFiles;
            
        } catch (error) {
            console.error('❌ Error finding test files:', error);
            return [];
        }
    }

    isTestFile(filename) {
        const testPatterns = [
            /\.test\.js$/,
            /\.spec\.js$/,
            /\.test\.ts$/,
            /\.spec\.ts$/,
            /test\.js$/,
            /spec\.js$/
        ];
        
        return testPatterns.some(pattern => pattern.test(filename));
    }

    async runTestFile(testFile) {
        try {
            console.log(`🧪 Running tests in ${testFile}...`);
            this.currentTest = testFile;
            this.emit('testFileStarted', { file: testFile });

            const startTime = Date.now();
            
            // Run the test file
            const result = await this.executeTestFile(testFile);
            
            const duration = Date.now() - startTime;
            
            const testResult = {
                file: testFile,
                status: result.success ? 'passed' : 'failed',
                duration: duration,
                output: result.output,
                error: result.error,
                tests: result.tests || []
            };

            this.testResults.push(testResult);
            
            console.log(`✅ ${testFile} completed in ${duration}ms`);
            this.emit('testFileCompleted', testResult);
            
            return testResult;
            
        } catch (error) {
            console.error(`❌ Error running test file ${testFile}:`, error);
            throw error;
        }
    }

    async executeTestFile(testFile) {
        return new Promise((resolve) => {
            const testDir = path.dirname(testFile);
            const command = `cd "${testDir}" && npm test`;
            
            const timeout = setTimeout(() => {
                process.kill(process.pid, 'SIGTERM');
                resolve({
                    success: false,
                    error: 'Test timeout',
                    output: '',
                    tests: []
                });
            }, this.testTimeout);

            exec(command, { timeout: this.testTimeout }, async (error, stdout, stderr) => {
                clearTimeout(timeout);
                
                if (error) {
                    // Try to auto-click to fix issues
                    await this.handleTestError(testFile, error);
                    
                    resolve({
                        success: false,
                        error: error.message,
                        output: stdout + stderr,
                        tests: this.parseTestOutput(stdout + stderr)
                    });
                } else {
                    resolve({
                        success: true,
                        output: stdout,
                        error: null,
                        tests: this.parseTestOutput(stdout)
                    });
                }
            });
        });
    }

    async handleTestError(testFile, error) {
        try {
            console.log(`🔧 Handling test error in ${testFile}...`);
            
            // Auto-click common fix buttons
            await this.autoClicker.clickAcceptButtons();
            await this.autoClicker.clickRunButtons();
            await this.autoClicker.clickSkipButtons();
            
            // Wait a bit for UI to update
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Try to open terminal if needed
            if (error.message.includes('command not found') || error.message.includes('npm')) {
                await this.autoClicker.openTerminal();
            }
            
        } catch (autoClickError) {
            console.log('⚠️ Auto-click error handling failed:', autoClickError.message);
        }
    }

    parseTestOutput(output) {
        try {
            const tests = [];
            const lines = output.split('\n');
            
            for (const line of lines) {
                // Parse Jest output
                if (line.includes('✓') || line.includes('PASS')) {
                    const match = line.match(/(✓|PASS)\s+(.+?)(?:\s+\((\d+ms)\))?/);
                    if (match) {
                        tests.push({
                            name: match[2].trim(),
                            status: 'passed',
                            duration: match[3] ? parseInt(match[3]) : 0
                        });
                    }
                } else if (line.includes('✗') || line.includes('FAIL')) {
                    const match = line.match(/(✗|FAIL)\s+(.+?)(?:\s+\((\d+ms)\))?/);
                    if (match) {
                        tests.push({
                            name: match[2].trim(),
                            status: 'failed',
                            duration: match[3] ? parseInt(match[3]) : 0
                        });
                    }
                }
            }
            
            return tests;
            
        } catch (error) {
            console.error('❌ Error parsing test output:', error);
            return [];
        }
    }

    generateTestSummary() {
        const total = this.testResults.length;
        const passed = this.testResults.filter(r => r.status === 'passed').length;
        const failed = this.testResults.filter(r => r.status === 'failed').length;
        const errors = this.testResults.filter(r => r.status === 'error').length;
        
        const totalDuration = this.testResults.reduce((sum, r) => sum + (r.duration || 0), 0);
        
        return {
            total,
            passed,
            failed,
            errors,
            successRate: total > 0 ? (passed / total * 100).toFixed(1) : 0,
            totalDuration: totalDuration,
            averageDuration: total > 0 ? (totalDuration / total).toFixed(0) : 0
        };
    }

    async runSpecificTest(testName) {
        try {
            console.log(`🧪 Running specific test: ${testName}`);
            
            const testFiles = await this.findTestFiles();
            const results = [];
            
            for (const testFile of testFiles) {
                try {
                    const result = await this.executeTestFile(testFile);
                    if (result.tests && result.tests.some(t => t.name.includes(testName))) {
                        results.push({
                            file: testFile,
                            test: testName,
                            result: result
                        });
                    }
                } catch (error) {
                    console.error(`❌ Error running test ${testName} in ${testFile}:`, error);
                }
            }
            
            return { success: true, results };
            
        } catch (error) {
            console.error(`❌ Error running specific test ${testName}:`, error);
            throw error;
        }
    }

    async watchTests() {
        try {
            console.log('👀 Starting test watcher...');
            
            // Run tests initially
            await this.runAllTests();
            
            // Watch for file changes
            const chokidar = require('chokidar');
            const testFiles = await this.findTestFiles();
            
            const watcher = chokidar.watch(testFiles, {
                ignored: /node_modules/,
                persistent: true
            });
            
            watcher.on('change', async (path) => {
                console.log(`📝 Test file changed: ${path}`);
                await this.runTestFile(path);
            });
            
            console.log('✅ Test watcher started');
            
        } catch (error) {
            console.error('❌ Error starting test watcher:', error);
            throw error;
        }
    }

    async retryFailedTests() {
        try {
            const failedTests = this.testResults.filter(r => r.status === 'failed' || r.status === 'error');
            
            if (failedTests.length === 0) {
                console.log('✅ No failed tests to retry');
                return { success: true, message: 'No failed tests to retry' };
            }
            
            console.log(`🔄 Retrying ${failedTests.length} failed tests...`);
            
            for (const testResult of failedTests) {
                try {
                    await this.runTestFile(testResult.file);
                } catch (error) {
                    console.error(`❌ Error retrying test ${testResult.file}:`, error);
                }
            }
            
            return { success: true, retried: failedTests.length };
            
        } catch (error) {
            console.error('❌ Error retrying failed tests:', error);
            throw error;
        }
    }

    getTestResults() {
        return {
            isRunning: this.isRunning,
            currentTest: this.currentTest,
            results: this.testResults,
            summary: this.generateTestSummary()
        };
    }

    async cleanup() {
        try {
            if (this.autoClicker) {
                await this.autoClicker.cleanup();
            }
            
            this.isRunning = false;
            this.testResults = [];
            this.currentTest = null;
            
            console.log('✅ TestRunner cleaned up');
            
        } catch (error) {
            console.error('❌ Error cleaning up TestRunner:', error);
        }
    }
}

module.exports = TestRunner;
