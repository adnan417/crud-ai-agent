import mongoose from "mongoose";

export async function connectDb(){
    try{
        const mongoUri:string = process.env.MONGO_URI || '';
        console.log(mongoUri)
        await mongoose.connect(mongoUri)
        console.log("Database connected")
    }catch(error){
        console.log("Failed to connect to DB ", error)
    }
}