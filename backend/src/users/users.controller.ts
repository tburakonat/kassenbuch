import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { AdminActionDto } from './dto/admin-action.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UsersService } from './users.service.js';

type AuthedRequest = Request & { user: { id: string } };

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Patch('me')
  updateOwnProfile(@Req() req: AuthedRequest, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateOwnProfile(req.user.id, dto);
  }

  @Patch('me/password')
  changeOwnPassword(@Req() req: AuthedRequest, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(req.user.id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Get()
  list() {
    return this.usersService.list();
  }

  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Patch(':id')
  update(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto, req.user.id);
  }

  /** Schaltet ein registriertes Konto frei. Die Rolle bleibt VIEWER und wird
   *  danach ueber PATCH geaendert. */
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Post(':id/approve')
  @HttpCode(200)
  approve(@Param('id') id: string, @Body() dto: AdminActionDto) {
    return this.usersService.approve(id, dto.locale ?? 'de');
  }

  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  deactivate(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.usersService.deactivate(id, req.user.id);
  }
}
