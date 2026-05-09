import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { PresignUploadDto, PresignUploadResponse } from './dto/presign.dto';
import { UploadsService } from './uploads.service';

@ApiTags('uploads')
@Controller('tours')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post(':id/upload')
  presign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: PresignUploadDto,
  ): Promise<PresignUploadResponse> {
    return this.uploads.presignTourUpload(id, body);
  }
}
