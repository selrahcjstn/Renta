import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/public.decorator.js';
import { DiscoveryService } from './discovery.service.js';
import { ItemSearchDto, ShopSearchDto } from './dto/search.dto.js';
import { ListingPageEntity, ShopPageEntity } from './entities/cards.entity.js';

/** Public browsing (PRD business rule 2): no sign-in needed. */
@ApiTags('discovery')
@Controller()
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Public()
  @Get('items')
  @ApiOperation({ summary: 'Search published items: keyword, category, price, distance; sorted and paged' })
  @ApiOkResponse({ type: ListingPageEntity })
  items(@Query() query: ItemSearchDto) {
    return this.discovery.searchItems(query);
  }

  @Public()
  @Get('shops')
  @ApiOperation({ summary: 'Search active shops by name, nearest first when lat/lng are given' })
  @ApiOkResponse({ type: ShopPageEntity })
  shops(@Query() query: ShopSearchDto) {
    return this.discovery.searchShops(query);
  }
}
