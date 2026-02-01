import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { IntegrationService } from './integration.service';
import { LinkMenuItemDto, DeductStockDto } from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Integration')
@Controller('integration')
export class IntegrationController {
  constructor(private readonly integrationService: IntegrationService) {}

  @Get('menu-items')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get menu items from food-ordering service' })
  @ApiResponse({ status: 200, description: 'List of menu items' })
  getMenuItems() {
    return this.integrationService.getMenuItems();
  }

  @Get('links')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all inventory-menu item links' })
  @ApiResponse({ status: 200, description: 'List of links' })
  getAllLinks() {
    return this.integrationService.getAllLinks();
  }

  @Get('links/menu/:menuItemId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get links for a specific menu item' })
  @ApiResponse({ status: 200, description: 'List of links for menu item' })
  getLinksByMenuItem(@Param('menuItemId', ParseIntPipe) menuItemId: number) {
    return this.integrationService.getLinksByMenuItem(menuItemId);
  }

  @Post('links')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create inventory-menu item link (Admin only)' })
  @ApiResponse({ status: 201, description: 'Link created' })
  @ApiResponse({ status: 409, description: 'Link already exists' })
  createLink(@Body() dto: LinkMenuItemDto) {
    return this.integrationService.createLink(dto);
  }

  @Put('links/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update inventory-menu item link (Admin only)' })
  @ApiResponse({ status: 200, description: 'Link updated' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  updateLink(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: Partial<LinkMenuItemDto>,
  ) {
    return this.integrationService.updateLink(id, dto);
  }

  @Delete('links/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete inventory-menu item link (Admin only)' })
  @ApiResponse({ status: 200, description: 'Link deleted' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  deleteLink(@Param('id', ParseIntPipe) id: number) {
    return this.integrationService.deleteLink(id);
  }

  @Post('deduct')
  @ApiOperation({
    summary: 'Deduct stock for order (webhook from food-ordering)',
  })
  @ApiResponse({ status: 200, description: 'Stock deducted' })
  deductStock(@Body() dto: DeductStockDto) {
    return this.integrationService.deductStockForOrder(dto);
  }
}
