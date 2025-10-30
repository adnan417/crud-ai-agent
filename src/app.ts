import { connectDb } from "./config/db.js"
import { configDotenv } from "dotenv";
import { IUser,User } from "./models/user.js";
import { UpdateResult, DeleteResult } from "mongoose";
import axios from 'axios';
import readlineSync from "readline-sync";

configDotenv()
await connectDb();

//CRUD function
async function createUser(name:string,email:string): Promise<string|undefined>{
    try{
        const user:IUser = await User.create({name,email})

        return user.id;
    }catch(error){
        console.log("Error in creating user")
    }
}

async function updateUser(newName:string,email:string): Promise<boolean|undefined>{
    try{
        const updatedResult: UpdateResult = await User.updateOne({email:email},{name:newName})

        return updatedResult.acknowledged && updatedResult.modifiedCount>0;
    }catch(error){
        console.log("Error in updating user")
    }
}

async function findAllUsers(): Promise<IUser[]|undefined>{
    try{
        const users:IUser[] = await User.find();
        return users;
    }catch(error){
        console.log("Error in fetching user")
    }
}

async function deleteUser(email:string): Promise<boolean|undefined>{
    try {
    const deletedResult: DeleteResult = await User.deleteOne({ email });
    return deletedResult.acknowledged && deletedResult.deletedCount > 0;
  } catch (error) {
    console.error("❌ Error in deleting user:", error);
  }
}

const tools = {
    createUser:createUser,
    updateUser:updateUser,
    findAllUsers:findAllUsers,
    deleteUser:deleteUser
}

//Setup OpenRouter Client
const openRouter = axios.create({
    baseURL: "https://openrouter.ai/api/v1",
    headers:{
        "Authorization":`Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type":"application/json"
    }
});


const SYSTEM_PROMPT = `You are an AI User database assistent with PLAN, ACTION, OBSERVATION and OUTPUT states. Wait for the user prompt and first PLAN using available tools.
After planning, take the ACTION with appropriate tools and wait for OBSERVATION based on ACTION.
Once you get the observations, return the AI response based on the START prompt and observation.

You can manage users by adding,fetching,updating and deleting them.
You must strictly follow the JSON output format.

User DB schema:
name: string,
email: string

Available Tools:
- createUser(): Create a new user in the db and takes name and email as a string input
- updateUser(): Update the user name and takes email as string input
- findAllUsers(): Fetches all the users present in the db
- deleteUser(): Deletes the user by email as string input

Example:
START
{"type":"user", "user":"Add a user with name Temp"}
{"type:"plan", "plan":"I will try to get the email of the user"}
{"type":"output","output":"Can you tell me the email of the user"}
{"type":"user", "user":"The email of the user is temp@gmail.com"}
{"type":"plan", "plan":"I will user createUser to create a new user in the db"}
{"type":"action", "function":"createUser", "input_1":"Temp", "input_2":"temp@gmail.com"}
{"type":"observation","observation":"hgszifg1230vkvfa"}
{"type":"output", "output":"User created successfully"}
`;

const messages = [
    {
        role:'system',
        content: SYSTEM_PROMPT
    }
]

while(true){
    const userQuery = readlineSync.question('>> ');
    const userMessage = {
        type:'user',
        user: userQuery
    }

    messages.push({role:'user', content:JSON.stringify(userMessage)});

    while(true){
        const response = await openRouter.post("/chat/completions", {
            model: "gpt-4o-mini",
            messages: messages,
            response_format:{type:'json_object'}
        });

        const message = response.data.choices?.[0]?.message?.content;

        messages.push({role:'assistant', content: message})

        const result = JSON.parse(message);

        if(result.type === 'output'){
            console.log(result.output)
            break;
        } else if (result.type === 'action'){

            const fn = tools[result.function as keyof typeof tools]

            if(!fn){
                throw new Error('Invalid tool call');
            }

            const observation = await fn(result.input_1, result.input_2);

            const observationMessage = {
                type:"observation",
                observation: observation
            }

            messages.push({role:'developer', content: JSON.stringify(observationMessage)});
        }
    }


}

