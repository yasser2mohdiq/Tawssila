export type UserRole = 'ADMIN' | 'DISPATCHER' | 'LIVREUR' | 'CLIENT';
export interface User { id: number | null; nom: string; email: string; role: UserRole; }
