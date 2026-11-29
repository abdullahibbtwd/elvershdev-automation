import { IsArray, IsIn, IsOptional } from 'class-validator';

export class RepublishPictureDto {
  @IsOptional()
  @IsArray()
  @IsIn(['FACEBOOK', 'INSTAGRAM'], { each: true })
  platforms?: Array<'FACEBOOK' | 'INSTAGRAM'>;
}
