module.exports = {
  apps: [{
    name: "bank-notifier-server",
    script: "./index.js",
    env: {
      NODE_ENV: "production",
      PORT: 3000,
      DATABASE_URL: "postgresql://neondb_owner:npg_ScG2Thgy7xCw@ep-winter-sky-a4v848ew-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require"
    }
  }]
}
