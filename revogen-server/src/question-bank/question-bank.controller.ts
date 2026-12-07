import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import { QuestionBankService } from './question-bank.service';
import { AdminGuard } from '../auth/admin.guard';
import { SuperAdminGuard } from '../auth/super-admin.guard';

/*
 * The shared MCQ bank. Recruiters can read it to build tests; only super admins
 * can add, edit or delete questions, because every recruiter's tests and the
 * practice tests draw from it.
 */

@Controller('question-bank')
export class QuestionBankController {
  constructor(
    private readonly questionBankService:
      QuestionBankService,
  ) {}

  @Post()
  @UseGuards(
    AuthGuard('jwt'),
    SuperAdminGuard,
  )
  create(
    @Body() body: any,
  ) {
    return this.questionBankService.create(
      body,
    );
  }

  @Get('categories')
  @UseGuards(
    AuthGuard('jwt'),
    AdminGuard,
  )
  getCategories() {
    return this.questionBankService.getCategories();
  }

  @Get()
  @UseGuards(
    AuthGuard('jwt'),
    AdminGuard,
  )
  findAll(
    @Query('category')
    category?: string,
  ) {
    return this.questionBankService.findAll(
      category,
    );
  }

  @Get('stats')
@UseGuards(
  AuthGuard('jwt'),
  AdminGuard,
)
getStats() {
  return this.questionBankService.getStats();
}



  @Get(':id')
  @UseGuards(
    AuthGuard('jwt'),
    AdminGuard,
  )
  findOne(
    @Param('id') id: string,
  ) {
    return this.questionBankService.findOne(
      id,
    );
  }

  @Patch(':id')
  @UseGuards(
    AuthGuard('jwt'),
    SuperAdminGuard,
  )
  update(
    @Param('id') id: string,

    @Body() body: any,
  ) {
    return this.questionBankService.update(
      id,
      body,
    );
  }

  @Delete(':id')
  @UseGuards(
    AuthGuard('jwt'),
    SuperAdminGuard,
  )
  remove(
    @Param('id') id: string,
  ) {
    return this.questionBankService.remove(
      id,
    );
  }

  
}