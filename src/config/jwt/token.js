import jwt from 'jsonwebtoken';
import logger from '../../config/logger/winston.js';


const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET ;

const accessTokenExpiresIn = process.env.ACCESS_TOKEN_EXPIRES_IN;


if(!accessTokenSecret || !accessTokenExpiresIn){
    throw new Error('ACCESS_TOKEN_SECRET and ACCESS_TOKEN_EXPIRES_IN must be defined in environment variables');
    logger.error('ACCESS_TOKEN_SECRET and ACCESS_TOKEN_EXPIRES_IN must be defined in environment variables',error);
}

const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET ;

const refreshTokenExpiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN;

if(!refreshTokenSecret || !refreshTokenExpiresIn){

    throw new Error('REFRESH_TOKEN_SECRET and REFRESH_TOKEN_EXPIRES_IN must be defined in environment variables');
    logger.error('REFRESH_TOKEN_SECRET and REFRESH_TOKEN_EXPIRES_IN must be defined in environment variables',error);
}

const generateAccessToken = (payload) => {
    try{
        return jwt.sign(payload, accessTokenSecret, { expiresIn: accessTokenExpiresIn });
    }
    catch(error){
        logger.error('Error generating access token', error);
        throw error;
    }
}

const generateRefreshToken = (payload) => {
    try{
        return jwt.sign(payload, refreshTokenSecret, { expiresIn: refreshTokenExpiresIn });
    }
    catch(error){
        logger.error('Error generating refresh token', error);
        throw error;
    }
}

const verifyAccessToken = (token) => {
        try{
            return jwt.verify(token, accessTokenSecret);
        }
        catch(error){
            logger.error('Error verifying access token', error);
            throw error;
        }
}

const verifyRefreshToken = (token) => {
    try{
        return jwt.verify(token, refreshTokenSecret);
    }
    catch(error){
        logger.error('Error verifying refresh token', error);
        throw error;
    }
}


export { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken };