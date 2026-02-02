import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ReportsService, DateRangeDto } from './reports.service';

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('usage')
  @ApiOperation({ summary: 'Get material usage report' })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Usage report data' })
  getUsageReport(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const query: DateRangeDto = { startDate, endDate };
    return this.reportsService.getUsageReport(query);
  }

  @Get('cost')
  @ApiOperation({ summary: 'Get cost analysis report' })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Cost report data' })
  getCostReport(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const query: DateRangeDto = { startDate, endDate };
    return this.reportsService.getCostReport(query);
  }

  @Get('stock')
  @ApiOperation({ summary: 'Get stock status report' })
  @ApiResponse({ status: 200, description: 'Stock report data' })
  getStockReport() {
    return this.reportsService.getStockReport();
  }
}
