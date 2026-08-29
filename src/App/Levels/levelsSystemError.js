export class LevelsSystemError extends Error {
    static LEVEL_ERROR_CODES = {
        SYSTEM_LEVEL_LOADING_FAILED: 1,
        SYSTEM_LEVEL_JSON_INVALID: 2,

        USER_LEVEL_FILE_INVALID: 3,
        USER_LEVEL_CONFIGURATION_INVALID: 4,

        DATABASE_OPEN_FAILED: 5,
        DATABASE_READ_FAILED: 6,
        DATABASE_ADD_FAILED: 7,
        DATABASE_REMOVE_FAILED: 8
    };

    constructor(code, options = {}) {
        super(options.message, { cause: options.cause });

        this.name = "LevelSystemError";
        this.code = code;
        this.details = options.details;
    }
}
