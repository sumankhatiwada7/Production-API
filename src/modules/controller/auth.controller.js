import bcrypt from "bcrypt";
import logger from "../../config/logger/winston.js"
import { db } from "../../config/database/database.js";
import { eq } from "drizzle-orm";
import { users } from "../model/user.model.js";
import { loginSchema, registerSchema } from "../validation/validation.js";
import {generateAccessToken,generateRefreshToken,verifyRefreshToken} from "../../config/jwt/token.js";

export async function register(req, res) {
    try{
        const  validationResult=registerSchema.safeParse(req.body);
        if(!validationResult.success){
            logger.error(`Validation errors: ${JSON.stringify(validationResult.error.format())}`);
            return res.status(400).json({ message: 'Validation errors', errors: validationResult.error.format() });
        }

        const {name, email, password,role}= validationResult.data;
        const existingUser = await db.select().from(users).where(eq(users.email, email)).execute();
        if(existingUser.length>0){
            logger.error(`User with email ${email} already exists`);
            return res.status(400).json({ message: 'User with this email already exists' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await db.insert(users).values({name,email,password:hashedPassword,role}).
      returning({id:users.id,name:users.name,email:users.email,role:users.role});
      logger.info(`User registered successfully: ${JSON.stringify(newUser)}`);
        res.status(201).json({ message: 'User registered successfully', user: newUser[0] });
    }
    catch(error){
        logger.error(`Error in register controller: ${error.message}`);
        res.status(500).json({ message: 'Internal server error' });
    }
}

export async function login(req, res) {
    try{
    const validationResult=loginSchema.safeParse(req.body);
    if(!validationResult.success){
            logger.error(`Validation errors: ${JSON.stringify(validationResult.error.format())}`);
            return res.status(400).json({ message: 'Validation errors', errors: validationResult.error.format() });
    }
    const {email,password}=validationResult.data;
    const user = await db.select().from(users).where(eq(users.email,email)).execute();
    if(user.length===0){
        logger.error(`User with email ${email} not found`);
        return res.status(404).json({ message: 'User with this email not found' });
    
    }
    const isPasswordValid = await bcrypt.compare(password,user[0].password);
    if(!isPasswordValid){
        logger.error(`Invalid password for user with email ${email}`);
        return res.status(401).json({ message: 'Invalid password' });
}
   const accessToken = generateAccessToken({ id: user[0].id, email: user[0].email, role: user[0].role });
    const refreshToken = generateRefreshToken({ id: user[0].id, email: user[0].email, role: user[0].role });
    const updatedUser = await db.update(users).set({refresh_token:refreshToken}).where(eq(users.id,user[0].id)).returning({id:users.id,name:users.name,email:users.email,role:users.role});
        res.cookie('refreshToken', refreshToken, { httpOnly: true, secure: true });
        const userResponse ={
            id: updatedUser[0].id,
            name: updatedUser[0].name,
            email: updatedUser[0].email,
            role: updatedUser[0].role
        };
        res.status(200).json({ message: 'Login successful', accessToken, user: userResponse });

    }

    
     catch(error){   
        logger.error(`Error in login controller: ${error.message}`);
        res.status(500).json({ message: 'Internal server error' });
      }
}


export async function refreshToken(req, res) {
    try{
       const refreshToken = req.cookies.refreshToken;
       if(!refreshToken){
            logger.error(`No refresh token provided`);
           return res.status(401).json({ message: 'No refresh token provided' });
       }
       const verifiedToken =verifyRefreshToken(refreshToken);
       if(!verifiedToken){
            logger.error(`Invalid refresh token`);
           return res.status(401).json({ message: 'Invalid refresh token' });
       }
       const user = await db.select().from(users).where(eq(users.id,verifiedToken.id)).execute();
       if(user.length===0){
            logger.error(`User not found for refresh token`);
              return res.status(404).json({ message: 'User not found' });
       }
       const newAccessToken = generateAccessToken({ id: user[0].id, email: user[0].email, role: user[0].role });
       res.status(200).json({ message: 'New access token generated', accessToken: newAccessToken });
    }catch(error){
        logger.error(`Error in refreshToken controller: ${error.message}`);
        res.status(500).json({ message: 'Internal server error' });
    }
}
