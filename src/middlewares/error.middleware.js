import { ApiError } from "../utils/ApiError.js";

const errorHandler = (err, req, res, next) => {
    let error = err;

    
    if (!(error instanceof ApiError)) {
      
        if (error.name === "ValidationError") {
            const message = "Validation Error";
           
            const errors = error.errors
                ? Object.values(error.errors).map(e => e.message || e)
                : [];
            error = new ApiError(400, message, errors, err.stack);
        } else {
            const statusCode = error.statusCode || error.status || 500;
            const message = error.message || "Internal Server Error";
            error = new ApiError(statusCode, message, [], err.stack);
        }
    }

    const response = {
        success: error.success, 
        message: error.message,
        errors: error.errors,
       
    };

    return res.status(error.statusCode).json(response);
};

export { errorHandler };


