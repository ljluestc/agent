const puppeteer = require('puppeteer');

class AutoClicker {
    constructor() {
        this.browser = null;
        this.page = null;
        this.isInitialized = false;
        this.clickInterval = null;
        this.isRunning = false;
        this.clickCount = 0;
        this.maxClicks = 1000; // Safety limit
    }

    async initialize() {
        try {
            if (this.isInitialized) return;

            console.log('🤖 Initializing AutoClicker...');
            
            this.browser = await puppeteer.launch({
                headless: false,
                defaultViewport: null,
                args: [
                    '--start-maximized',
                    '--disable-web-security',
                    '--disable-features=VizDisplayCompositor'
                ]
            });

            this.page = await this.browser.newPage();
            this.isInitialized = true;
            
            console.log('✅ AutoClicker initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize AutoClicker:', error);
            throw error;
        }
    }

    async performAction(selector, action = 'click') {
        try {
            if (!this.isInitialized) {
                await this.initialize();
            }

            switch (action) {
                case 'click':
                    return await this.click(selector);
                case 'doubleClick':
                    return await this.doubleClick(selector);
                case 'rightClick':
                    return await this.rightClick(selector);
                case 'hover':
                    return await this.hover(selector);
                case 'type':
                    return await this.type(selector, arguments[2]);
                case 'select':
                    return await this.select(selector, arguments[2]);
                default:
                    throw new Error(`Unknown action: ${action}`);
            }
            
        } catch (error) {
            console.error(`❌ Error performing action ${action}:`, error);
            throw error;
        }
    }

    async click(selector) {
        try {
            const element = await this.page.$(selector);
            if (!element) {
                throw new Error(`Element not found: ${selector}`);
            }

            await element.click();
            this.clickCount++;
            
            console.log(`🖱️ Clicked: ${selector} (${this.clickCount} total clicks)`);
            
            return { success: true, action: 'click', selector, clickCount: this.clickCount };
            
        } catch (error) {
            console.error(`❌ Error clicking ${selector}:`, error);
            throw error;
        }
    }

    async doubleClick(selector) {
        try {
            const element = await this.page.$(selector);
            if (!element) {
                throw new Error(`Element not found: ${selector}`);
            }

            await element.click({ clickCount: 2 });
            this.clickCount += 2;
            
            console.log(`🖱️ Double-clicked: ${selector}`);
            
            return { success: true, action: 'doubleClick', selector };
            
        } catch (error) {
            console.error(`❌ Error double-clicking ${selector}:`, error);
            throw error;
        }
    }

    async rightClick(selector) {
        try {
            const element = await this.page.$(selector);
            if (!element) {
                throw new Error(`Element not found: ${selector}`);
            }

            await element.click({ button: 'right' });
            this.clickCount++;
            
            console.log(`🖱️ Right-clicked: ${selector}`);
            
            return { success: true, action: 'rightClick', selector };
            
        } catch (error) {
            console.error(`❌ Error right-clicking ${selector}:`, error);
            throw error;
        }
    }

    async hover(selector) {
        try {
            const element = await this.page.$(selector);
            if (!element) {
                throw new Error(`Element not found: ${selector}`);
            }

            await element.hover();
            
            console.log(`🖱️ Hovered: ${selector}`);
            
            return { success: true, action: 'hover', selector };
            
        } catch (error) {
            console.error(`❌ Error hovering ${selector}:`, error);
            throw error;
        }
    }

    async type(selector, text) {
        try {
            const element = await this.page.$(selector);
            if (!element) {
                throw new Error(`Element not found: ${selector}`);
            }

            await element.type(text);
            
            console.log(`⌨️ Typed "${text}" into: ${selector}`);
            
            return { success: true, action: 'type', selector, text };
            
        } catch (error) {
            console.error(`❌ Error typing into ${selector}:`, error);
            throw error;
        }
    }

    async select(selector, value) {
        try {
            const element = await this.page.$(selector);
            if (!element) {
                throw new Error(`Element not found: ${selector}`);
            }

            await element.select(value);
            
            console.log(`📋 Selected "${value}" in: ${selector}`);
            
            return { success: true, action: 'select', selector, value };
            
        } catch (error) {
            console.error(`❌ Error selecting in ${selector}:`, error);
            throw error;
        }
    }

    async startAutoClicking(selectors, interval = 2000) {
        try {
            if (this.isRunning) {
                console.log('⚠️ Auto-clicking already running');
                return;
            }

            this.isRunning = true;
            console.log(`🔄 Starting auto-clicking with ${interval}ms interval`);
            
            this.clickInterval = setInterval(async () => {
                try {
                    if (this.clickCount >= this.maxClicks) {
                        console.log('🛑 Max clicks reached, stopping auto-clicking');
                        await this.stopAutoClicking();
                        return;
                    }

                    for (const selector of selectors) {
                        try {
                            await this.click(selector);
                            await this.page.waitForTimeout(500); // Small delay between clicks
                        } catch (error) {
                            // Continue with other selectors if one fails
                            console.log(`⚠️ Failed to click ${selector}: ${error.message}`);
                        }
                    }
                } catch (error) {
                    console.error('❌ Error in auto-clicking loop:', error);
                }
            }, interval);
            
        } catch (error) {
            console.error('❌ Error starting auto-clicking:', error);
            throw error;
        }
    }

    async stopAutoClicking() {
        try {
            if (!this.isRunning) {
                console.log('⚠️ Auto-clicking not running');
                return;
            }

            if (this.clickInterval) {
                clearInterval(this.clickInterval);
                this.clickInterval = null;
            }

            this.isRunning = false;
            console.log(`🛑 Auto-clicking stopped (${this.clickCount} total clicks)`);
            
        } catch (error) {
            console.error('❌ Error stopping auto-clicking:', error);
            throw error;
        }
    }

    async clickAcceptButtons() {
        try {
            const acceptSelectors = [
                '[data-testid="accept"]',
                '.accept-button',
                '[aria-label*="accept"]',
                'button:contains("Accept")',
                'button:contains("accept")',
                'button:contains("ACCEPT")',
                '.btn-accept',
                '.accept-btn'
            ];

            let clicked = 0;
            for (const selector of acceptSelectors) {
                try {
                    const elements = await this.page.$$(selector);
                    for (const element of elements) {
                        const isVisible = await element.isIntersectingViewport();
                        if (isVisible) {
                            await element.click();
                            clicked++;
                            console.log(`✅ Clicked accept button: ${selector}`);
                        }
                    }
                } catch (error) {
                    // Continue with other selectors
                }
            }

            return { success: true, clicked, selectors: acceptSelectors };
            
        } catch (error) {
            console.error('❌ Error clicking accept buttons:', error);
            throw error;
        }
    }

    async clickRunButtons() {
        try {
            const runSelectors = [
                '[data-testid="run"]',
                '.run-button',
                '[aria-label*="run"]',
                'button:contains("Run")',
                'button:contains("run")',
                'button:contains("RUN")',
                '.btn-run',
                '.run-btn',
                'button:contains("Execute")',
                'button:contains("execute")'
            ];

            let clicked = 0;
            for (const selector of runSelectors) {
                try {
                    const elements = await this.page.$$(selector);
                    for (const element of elements) {
                        const isVisible = await element.isIntersectingViewport();
                        if (isVisible) {
                            await element.click();
                            clicked++;
                            console.log(`▶️ Clicked run button: ${selector}`);
                        }
                    }
                } catch (error) {
                    // Continue with other selectors
                }
            }

            return { success: true, clicked, selectors: runSelectors };
            
        } catch (error) {
            console.error('❌ Error clicking run buttons:', error);
            throw error;
        }
    }

    async clickSkipButtons() {
        try {
            const skipSelectors = [
                '[data-testid="skip"]',
                '.skip-button',
                '[aria-label*="skip"]',
                'button:contains("Skip")',
                'button:contains("skip")',
                'button:contains("SKIP")',
                '.btn-skip',
                '.skip-btn'
            ];

            let clicked = 0;
            for (const selector of skipSelectors) {
                try {
                    const elements = await this.page.$$(selector);
                    for (const element of elements) {
                        const isVisible = await element.isIntersectingViewport();
                        if (isVisible) {
                            await element.click();
                            clicked++;
                            console.log(`⏭️ Clicked skip button: ${selector}`);
                        }
                    }
                } catch (error) {
                    // Continue with other selectors
                }
            }

            return { success: true, clicked, selectors: skipSelectors };
            
        } catch (error) {
            console.error('❌ Error clicking skip buttons:', error);
            throw error;
        }
    }

    async openTerminal() {
        try {
            const terminalSelectors = [
                '[data-testid="terminal"]',
                '.terminal-button',
                '[aria-label*="terminal"]',
                'button:contains("Terminal")',
                'button:contains("terminal")',
                'button:contains("TERMINAL")',
                '.btn-terminal',
                '.terminal-btn',
                'button:contains("Console")',
                'button:contains("console")'
            ];

            let clicked = 0;
            for (const selector of terminalSelectors) {
                try {
                    const elements = await this.page.$$(selector);
                    for (const element of elements) {
                        const isVisible = await element.isIntersectingViewport();
                        if (isVisible) {
                            await element.click();
                            clicked++;
                            console.log(`💻 Clicked terminal button: ${selector}`);
                        }
                    }
                } catch (error) {
                    // Continue with other selectors
                }
            }

            return { success: true, clicked, selectors: terminalSelectors };
            
        } catch (error) {
            console.error('❌ Error opening terminal:', error);
            throw error;
        }
    }

    async waitForElement(selector, timeout = 10000) {
        try {
            await this.page.waitForSelector(selector, { timeout });
            return true;
        } catch (error) {
            console.log(`⏰ Element not found within timeout: ${selector}`);
            return false;
        }
    }

    async takeScreenshot(filename = 'screenshot.png') {
        try {
            await this.page.screenshot({ path: filename, fullPage: true });
            console.log(`📸 Screenshot saved: ${filename}`);
            return { success: true, filename };
        } catch (error) {
            console.error('❌ Error taking screenshot:', error);
            throw error;
        }
    }

    getStats() {
        return {
            isInitialized: this.isInitialized,
            isRunning: this.isRunning,
            clickCount: this.clickCount,
            maxClicks: this.maxClicks
        };
    }

    async cleanup() {
        try {
            if (this.isRunning) {
                await this.stopAutoClicking();
            }
            
            if (this.browser) {
                await this.browser.close();
            }
            
            this.isInitialized = false;
            console.log('✅ AutoClicker cleaned up');
            
        } catch (error) {
            console.error('❌ Error cleaning up AutoClicker:', error);
        }
    }
}

module.exports = AutoClicker;
