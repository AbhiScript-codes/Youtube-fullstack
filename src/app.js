import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import dotenv from "dotenv"
import { ApiError } from "./utils/ApiError.js"
import { ApiResponse } from "./utils/ApiResponse.js"

dotenv.config({ path: './.env' })

const app = express()

const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter((origin) => origin && origin !== "*")

const corsOptions = {
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
            return callback(null, true)
        }
        return callback(new Error("Origin is not allowed by CORS"))
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}

app.use(cors(corsOptions))

app.use(express.json({limit: "16kb"}))
app.use(express.urlencoded({extended: true, limit: "16kb"}))
app.use(express.static("public"))
app.use(cookieParser())


//routes import
import userRouter from './routes/user.routes.js'
import healthcheckRouter from "./routes/healthcheck.routes.js"
import tweetRouter from "./routes/tweet.routes.js"
import subscriptionRouter from "./routes/subscription.routes.js"
import videoRouter from "./routes/video.routes.js"
import commentRouter from "./routes/comment.routes.js"
import likeRouter from "./routes/like.routes.js"
import playlistRouter from "./routes/playlist.routes.js"
import dashboardRouter from "./routes/dashboard.routes.js"

//routes declaration
app.use("/api/v1/healthcheck", healthcheckRouter)
app.use("/api/v1/users", userRouter)
app.use("/api/v1/tweets", tweetRouter)
app.use("/api/v1/subscriptions", subscriptionRouter)
app.use("/api/v1/videos", videoRouter)
app.use("/api/v1/comments", commentRouter)
app.use("/api/v1/likes", likeRouter)
app.use("/api/v1/playlist", playlistRouter)
app.use("/api/v1/dashboard", dashboardRouter)

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error)
    }

    const errorStatus = error.statusCode || error.status
    const statusCode = error instanceof ApiError
        ? error.statusCode
        : error.code === 11000
            ? 409
            : error.name === "ValidationError" || error.name === "CastError"
                ? 400
                : error.name === "MulterError"
                    ? error.code === "LIMIT_FILE_SIZE" ? 413 : 400
                    : Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus <= 599
                        ? errorStatus
                        : 500
    const message = statusCode >= 500 && process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : error.message || "Something went wrong"
    const response = new ApiResponse(statusCode, null, message)

    if (error.errors?.length) {
        response.errors = error.errors
    }

    return res.status(statusCode).json(response)
})

// http://localhost:8000/api/v1/users/register

export { app }














// import express from "express"
// import cors from "cors"
// import cookieParser from "cookie-parser"

// const app = express()

// app.use(cors({
//     origin: process.env.CORS_ORIGIN,
//     credentials: true
// }))

// app.use(express.json({limit: "16kb"}))
// app.use(express.urlencoded({extended: true, limit: "16kb"}))
// app.use(express.static("public"))
// app.use(cookieParser())



// // app.get("/", (req, res) => {
// //     res.status(200).json({ status: "ok" });
// // }); 

// //routes import
// import userRouter from './routes/user.routes.js'





// //routes declaration
// app.use("/api/v1/users",userRouter)

// //http://localhost:8000/api/v1/users/register

// export { app }
