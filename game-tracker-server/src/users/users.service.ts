import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../lib/prisma.service.js';
import { put } from '@vercel/blob';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UsersService {
  private readonly blobToken: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.blobToken = this.configService.getOrThrow('BLOB_READ_WRITE_TOKEN');
  }

  async getById(id: number) {
    const user = await this.prisma.users.findUnique({
      where: { userId: id },
      select: {
        userId: true,
        email: true,
        username: true,
        avatar: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  async getByName(name: string) {
    const user = await this.prisma.users.findFirst({
      where: { username: name },
      select: {
        userId: true,
        username: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  async editUser(
    id: number,
    email: string | undefined,
    username: string | undefined,
  ) {
    await this.prisma.users.update({
      where: { userId: id },
      data: {
        email,
        username,
      },
    });
  }

  async uploadAvatar(
    fileName: string,
    file: Buffer,
    fileMimetype: string,
    userId: number,
  ) {
    const { url: avatarUrl } = await put(
      `avatars/${userId}/${fileName}`,
      file,
      {
        access: 'public',
        contentType: fileMimetype,
        addRandomSuffix: true,
        token: this.blobToken,
      },
    );

    await this.prisma.users.update({
      where: { userId: userId },
      data: { avatar: avatarUrl },
    });
  }
}
