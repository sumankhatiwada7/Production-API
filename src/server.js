import app from "./app"

const port = process.env.Port||3000;

app.listen(port,()=>{
    console.log(`listening on http://localhost/${port}}`)
})


export default server;