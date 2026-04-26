import { CreateUserDTO, LoginDTO, AuthResponse, PublicUser } from '../types';
export declare class AuthService {
    /**
     * Регистрация нового пользователя
     */
    register(userData: CreateUserDTO): Promise<AuthResponse>;
    /**
     * Вход пользователя по email + пароль
     */
    login(dto: LoginDTO): Promise<AuthResponse>;
    /**
     * Получение профиля текущего пользователя
     */
    getMe(userId: number): Promise<PublicUser>;
}
export declare const authService: AuthService;
//# sourceMappingURL=authService.d.ts.map