module.exports = {
    apps: [{
        name: "antonio-app",
        script: "./src/server/app.js",
        env: {
            NODE_ENV: "production",
            PORT: 3000
        }
    }]
}
