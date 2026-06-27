import { IsEmail } from 'class-validator';

export class AddClientDto {
  @IsEmail({}, { message: 'Invalid email format' })
  email: string;
}
