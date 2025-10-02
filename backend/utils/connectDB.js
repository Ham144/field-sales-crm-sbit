import mongoose from "mongoose";


export const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.NODE_ENV == "production" ? process.env.MONGO_URI_PROD : process.env.MONGO_URI_DEV);
        console.log(`DATABASE Telah berhasil tersambung: ${conn.connection.host}` + process.env.NODE_ENV == "production" ? " (production)" : " (development)");
    } catch (error) {
        console.log(error);
        process.exit(1);
    }
};