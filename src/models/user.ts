import mongoose, {Schema,Document, modelNames} from "mongoose";

interface IUser extends Document{
    name:string;
    email:string;
}

const UserSchema = new Schema<IUser>({
    name:{
        type:String
    },
    email:{
        type:String
    }
})

const User = mongoose.model<IUser>("User",UserSchema);

export {User,IUser};