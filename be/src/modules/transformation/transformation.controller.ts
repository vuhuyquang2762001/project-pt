import {
  Controller, Get, Post, Delete, Body, Param,
  UseGuards, UseInterceptors, UploadedFile, ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { TransformationService } from './transformation.service';
import { CreateTransformationDto } from './dto/create-transformation.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/transformation')
@UseGuards(JwtAuthGuard)
export class TransformationController {
  constructor(private transformationService: TransformationService) {}

  @Post('photo')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(process.cwd(), 'uploads', 'transformations'),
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
  create(
    @CurrentUser('id') userId: number,
    @Body() dto: CreateTransformationDto,
    @UploadedFile() file?: { filename: string },
  ) {
    const photoUrl = file ? `/uploads/transformations/${file.filename}` : undefined;
    return this.transformationService.create(userId, dto, photoUrl);
  }

  @Get()
  findAll(@CurrentUser('id') userId: number) {
    return this.transformationService.findAll(userId);
  }

  @Delete(':id')
  remove(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.transformationService.remove(userId, id);
  }
}
