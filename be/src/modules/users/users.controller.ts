import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { BodyLogDto } from './dto/body-log.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ConfigService } from '@nestjs/config';

@Controller('api/users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private usersService: UsersService,
    private configService: ConfigService,
  ) {}

  @Get('profile')
  getProfile(@CurrentUser('id') userId: number) {
    return this.usersService.getProfile(userId);
  }

  @Put('profile')
  updateProfile(@CurrentUser('id') userId: number, @Body() dto: UpdateUserDto) {
    return this.usersService.updateProfile(userId, dto);
  }

  @Post('body-log')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: diskStorage({
        destination: join(process.cwd(), 'uploads', 'body-logs'),
        filename: (req, file, cb) => {
          const userId = (req as any).user?.id || 'unknown';
          const ext = extname(file.originalname);
          cb(null, `${userId}_${Date.now()}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/^image\/(jpg|jpeg|png|webp)$/)) {
          cb(new Error('Only image files are allowed'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  createBodyLog(
    @CurrentUser('id') userId: number,
    @Body() dto: BodyLogDto,
    @UploadedFile() file?: { filename: string; path: string; mimetype: string; size: number },
  ) {
    const photoUrl = file
      ? `/uploads/body-logs/${file.filename}`
      : undefined;
    return this.usersService.createBodyLog(userId, dto, photoUrl);
  }

  @Get('body-logs')
  getBodyLogs(
    @CurrentUser('id') userId: number,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.usersService.getBodyLogs(userId, limit || 10, offset || 0);
  }
}
