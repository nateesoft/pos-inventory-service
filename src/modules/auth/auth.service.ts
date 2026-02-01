import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface User {
  id: number;
  username: string;
  role: string;
  name: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly foodOrderingUrl: string;

  constructor(private configService: ConfigService) {
    this.foodOrderingUrl =
      this.configService.get<string>('FOOD_ORDERING_URL') ||
      'http://localhost:3001';
  }

  async validateUser(userId: number): Promise<User | null> {
    try {
      // Call food-ordering service to validate user
      const response = await fetch(
        `${this.foodOrderingUrl}/api/auth/validate/${userId}`,
      );

      if (!response.ok) {
        this.logger.warn(`User validation failed for userId: ${userId}`);
        return null;
      }

      const user = await response.json();
      return user;
    } catch (error) {
      this.logger.error(`Error validating user: ${error}`);
      // Fallback: For development, return mock user if food-ordering is not available
      if (process.env.NODE_ENV === 'development') {
        this.logger.warn('Using mock user for development');
        return {
          id: userId,
          username: 'dev-user',
          role: 'ADMIN',
          name: 'Development User',
        };
      }
      return null;
    }
  }
}
