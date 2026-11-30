import { AppError } from "./AppError";

const MAX_ID = 1000000000; 

const parseId = (value: unknown): number => {
  const id = Number(value);

  if (!/^\d+$/.test(String(value)) || id < 1 || id > MAX_ID) {
    throw new AppError(400, "Invaled id");
  }

  return id;
};

export default parseId;