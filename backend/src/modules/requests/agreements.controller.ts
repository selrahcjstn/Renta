import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { AgreementsService } from './agreements.service.js';
import { AcknowledgeAgreementDto, ReviseAgreementDto } from './dto/agreement.dto.js';
import { AgreementEntity } from './entities/agreement.entity.js';

const Id = Param('id', ParseUUIDPipe);

/** The agreement for an accepted request, for its renter and the item owner (PRD 5.8). */
@ApiTags('agreements')
@ApiBearerAuth()
@Controller('rental-requests/:id/agreement')
export class AgreementsController {
  constructor(private readonly agreements: AgreementsService) {}

  @Get()
  @ApiOperation({ summary: 'The current version with acknowledgments, and earlier versions' })
  @ApiOkResponse({ type: AgreementEntity })
  get(@CurrentUser() user: UserEntity, @Id id: string) {
    return this.agreements.get(user.id, id);
  }

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Propose a new version; both sides must acknowledge it again' })
  @ApiOkResponse({ type: AgreementEntity })
  revise(@CurrentUser() user: UserEntity, @Id id: string, @Body() dto: ReviseAgreementDto) {
    return this.agreements.revise(user.id, id, dto);
  }

  @Post('acknowledge')
  @HttpCode(200)
  @ApiOperation({ summary: 'Agree to a version; confirmed once both sides agreed to the current version' })
  @ApiOkResponse({ type: AgreementEntity })
  acknowledge(@CurrentUser() user: UserEntity, @Id id: string, @Body() dto: AcknowledgeAgreementDto) {
    return this.agreements.acknowledge(user.id, id, dto);
  }
}
