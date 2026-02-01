import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { StockMovementsService } from './stock-movements.service';
import {
  CreateStockMovementDto,
  StockAdjustmentDto,
  QueryMovementsDto,
} from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../../common/decorators/current-user.decorator';

@ApiTags('Stock Movements')
@Controller('stock-movements')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StockMovementsController {
  constructor(private readonly stockMovementsService: StockMovementsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all stock movements with filters' })
  @ApiResponse({ status: 200, description: 'List of stock movements' })
  findAll(@Query() query: QueryMovementsDto) {
    return this.stockMovementsService.findAll(query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get movement summary by type' })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Movement summary' })
  getSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.stockMovementsService.getMovementSummary(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Get('item/:itemId')
  @ApiOperation({ summary: 'Get stock movements for a specific item' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of movements for item' })
  findByItem(
    @Param('itemId', ParseIntPipe) itemId: number,
    @Query('limit') limit?: string,
  ) {
    const limitNumber = limit ? parseInt(limit, 10) : 50;
    return this.stockMovementsService.findByItem(itemId, limitNumber);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get stock movement by ID' })
  @ApiResponse({ status: 200, description: 'Stock movement found' })
  @ApiResponse({ status: 404, description: 'Movement not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.stockMovementsService.findOne(id);
  }

  @Post('in')
  @ApiOperation({ summary: 'Record stock in (receive inventory)' })
  @ApiResponse({ status: 201, description: 'Stock in recorded' })
  stockIn(
    @Body() dto: CreateStockMovementDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.stockMovementsService.stockIn(dto, user);
  }

  @Post('out')
  @ApiOperation({ summary: 'Record stock out (use inventory)' })
  @ApiResponse({ status: 201, description: 'Stock out recorded' })
  @ApiResponse({ status: 400, description: 'Insufficient stock' })
  stockOut(
    @Body() dto: CreateStockMovementDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.stockMovementsService.stockOut(dto, user);
  }

  @Post('waste')
  @ApiOperation({ summary: 'Record waste (damaged/expired items)' })
  @ApiResponse({ status: 201, description: 'Waste recorded' })
  @ApiResponse({ status: 400, description: 'Insufficient stock' })
  recordWaste(
    @Body() dto: CreateStockMovementDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.stockMovementsService.recordWaste(dto, user);
  }

  @Post('adjust')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Adjust stock quantity (Admin only)' })
  @ApiResponse({ status: 201, description: 'Stock adjusted' })
  adjust(
    @Body() dto: StockAdjustmentDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.stockMovementsService.adjust(dto, user);
  }
}
