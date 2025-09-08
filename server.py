#!/usr/bin/env python3
"""
Simple HTTP server for the YOLO Agent Chess AI Demo
Serves the demo files and handles CORS for local development
"""

import http.server
import socketserver
import os
import sys
from urllib.parse import urlparse

class CORSRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def log_message(self, format, *args):
        # Custom log format
        sys.stdout.write(f"[{self.log_date_time_string()}] {format % args}\n")

def main():
    PORT = 8000
    
    # Change to the directory containing the demo files
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    print(f"🚀 Starting YOLO Agent Chess AI Demo Server...")
    print(f"📁 Serving files from: {os.getcwd()}")
    print(f"🌐 Server running at: http://localhost:{PORT}")
    print(f"🎯 Demo URL: http://localhost:{PORT}/index.html")
    print(f"📊 Auto-accept panel will be visible in the top-right corner")
    print(f"♟️  Chess board is interactive - click squares to make moves")
    print(f"🧪 Watch tests automatically fix themselves")
    print(f"🤖 Observe multi-agent training in real-time")
    print(f"\nPress Ctrl+C to stop the server")
    print("-" * 60)
    
    try:
        with socketserver.TCPServer(("", PORT), CORSRequestHandler) as httpd:
            httpd.serve_forever()
    except KeyboardInterrupt:
        print(f"\n\n🛑 Server stopped by user")
        print(f"👋 Thanks for trying the YOLO Agent Chess AI Demo!")
    except OSError as e:
        if e.errno == 48:  # Address already in use
            print(f"❌ Port {PORT} is already in use. Try a different port:")
            print(f"   python server.py --port 8001")
        else:
            print(f"❌ Error starting server: {e}")
        sys.exit(1)

if __name__ == "__main__":
    # Simple argument parsing
    if len(sys.argv) > 1 and sys.argv[1] == "--help":
        print("YOLO Agent Chess AI Demo Server")
        print("Usage: python server.py [--port PORT]")
        print("Default port: 8000")
        sys.exit(0)
    
    if len(sys.argv) > 2 and sys.argv[1] == "--port":
        try:
            PORT = int(sys.argv[2])
        except ValueError:
            print("❌ Invalid port number")
            sys.exit(1)
    
    main()
