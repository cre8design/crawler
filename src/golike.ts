export type Ok<T> = [T, null]

export type Err<E extends Error | string> = [null, E]

export type Result<T, ERR extends Error | string = Error | string> =
	| Ok<T>
	| Err<ERR>

export type Some<T> = [T, true]

export type None = [null, false]

export type Option<T> = Some<T> | None

export type Unwrap<T extends Result<any> | Option<any>> =
	T extends Ok<infer U> ? U : T extends Some<infer U> ? U : never

export type UnwrapErr<T extends Result<any> | Option<any>> =
	T extends Err<infer U> ? U : T extends None ? UnwrapNoneError : never

export class UnwrapNoneError extends Error {
	constructor() {
		super("Cannot unwrap None")
	}
}

export function ok<T>(value: T): Ok<T> {
	return [value, null]
}

export function err<E extends Error | string>(err: E): Err<E> {
	return [null, err]
}

export function some<T>(value: T): Some<T> {
	return [value, true]
}

export function none(): None {
	return [null, false]
}

export function unwrap<T>(result: Result<T> | Option<T>): T {
	if (typeof result[1] === "boolean") {
		if (result[1]) {
			return result[0] as T
		} else {
			throw new UnwrapNoneError()
		}
	} else {
		if (result[1] === null) {
			return result[0] as T
		} else if (result[1] instanceof Error) {
			throw result[1]
		} else if (typeof result[1] === "string") {
			throw new Error(result[1])
		} else {
			throw new Error("Unknown error type")
		}
	}
}

export function unwrapOr<T, R>(
	result: Result<T> | Option<T>,
	fallback: R
): T | R {
	if (typeof result[1] === "boolean") {
		if (result[1]) {
			return result[0] as T
		} else {
			return fallback
		}
	}
	if (result[0] !== null) {
		return result[0] as T
	} else {
		return fallback
	}
}

export function wrap<T>(promise: Promise<T>): Promise<Result<T>>
export function wrap<T>(func: () => T): Result<T>
export function wrap<T>(
	promiseOrFunc: Promise<T> | (() => T)
): Promise<Result<T>> | Result<T> {
	if (promiseOrFunc instanceof Promise) {
		return wrapAsync(promiseOrFunc as any)
	}
	return wrapSync(promiseOrFunc)
}

async function wrapAsync<T>(promise: Promise<T>): Promise<Result<T>> {
	try {
		const value = await promise
		return ok(value)
	} catch (e) {
		if (e instanceof Error) {
			return err(e)
		}
		console.error("Unkown Error:", e)
		return err(new Error("Something went wrong"))
	}
}

function wrapSync<T>(func: () => T): Result<T> {
	try {
		const value = func()
		return ok(value)
	} catch (e) {
		if (e instanceof Error) {
			return err(e)
		}
		console.error("Unkown Error:", e)
		return err(new Error("Something went wrong"))
	}
}
