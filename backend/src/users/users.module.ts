import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AccountTokensModule } from '../account-tokens/account-tokens.module.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' }), AccountTokensModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
