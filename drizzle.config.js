import "dotenv/config";
export default {
    schema:'./src/modules/model/*.model.js',
    out:'./drizzle',
    dialect: 'postgresql',
    dbCredentials: {
        url:process.env.database_url,
    }
    
}