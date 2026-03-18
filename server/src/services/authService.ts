import bcrypt from "bcrypt";
import {
  createUser,
  findDuplicateUser,
  findUserByEmailOrUsername,
  getUserById
} from "../repositories/authRepository.js";
import { AppError } from "../utils/appError.js";
import { signToken } from "../utils/jwt.js";

export const register = async (params: {
  username: string;
  email: string;
  password: string;
}) => {
  const duplicate = await findDuplicateUser(params.username, params.email);

  if (duplicate.usernameExists) {
    throw new AppError("用户名已存在", 409, "USERNAME_EXISTS");
  }

  if (duplicate.emailExists) {
    throw new AppError("邮箱已存在", 409, "EMAIL_EXISTS");
  }

  const passwordHash = await bcrypt.hash(params.password, 10);
  const user = await createUser({
    username: params.username,
    email: params.email,
    passwordHash
  });

  return {
    user,
    token: signToken(user)
  };
};

export const login = async (params: {
  emailOrUsername: string;
  password: string;
}) => {
  const user = await findUserByEmailOrUsername(params.emailOrUsername);

  if (!user) {
    throw new AppError("账号或密码错误", 401, "INVALID_CREDENTIALS");
  }

  const matched = await bcrypt.compare(params.password, user.passwordHash);
  if (!matched) {
    throw new AppError("账号或密码错误", 401, "INVALID_CREDENTIALS");
  }

  const authUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: user.role
  };

  return {
    user: authUser,
    token: signToken(authUser)
  };
};

export const getCurrentUser = async (id: number) => {
  const user = await getUserById(id);
  if (!user) {
    throw new AppError("用户不存在", 404, "USER_NOT_FOUND");
  }
  return user;
};

