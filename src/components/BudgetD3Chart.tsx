import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { DollarSign, PieChart, BarChart3, Info, Sparkles, TrendingUp } from 'lucide-react';
import { BuildSelection, CategoryType, Product } from '../types';
import { CurrencyCode, formatCompactPrice, formatPrice } from '../utils/currency';

interface BudgetD3ChartProps {
  selections: BuildSelection;
  totalPrice: number;
  targetBudget?: number;
  currency?: CurrencyCode;
  onSelectCategory?: (category: CategoryType) => void;
}

const CATEGORY_NAMES: Record<CategoryType, string> = {
  cpu: 'CPU',
  motherboard: 'Motherboard',
  ram: 'RAM',
  gpu: 'GPU',
  storage: 'Storage',
  psu: 'Power Supply',
  case: 'Case',
  cooler: 'CPU Cooler',
};

const CATEGORY_COLORS: Record<CategoryType, string> = {
  cpu: '#10b981', // emerald
  gpu: '#8b5cf6', // violet
  motherboard: '#3b82f6', // blue
  ram: '#f59e0b', // amber
  storage: '#06b6d4', // cyan
  psu: '#ec4899', // pink
  cooler: '#14b8a6', // teal
  case: '#6366f1', // indigo
};

interface SliceData {
  category: CategoryType;
  label: string;
  price: number;
  color: string;
  percentage: number;
}

export const BudgetD3Chart: React.FC<BudgetD3ChartProps> = ({
  selections,
  totalPrice,
  targetBudget = 2000,
  currency = 'INR',
  onSelectCategory,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [chartType, setChartType] = useState<'donut' | 'bar'>('donut');
  const [hoveredData, setHoveredData] = useState<SliceData | null>(null);

  // Prepare chart data items
  const chartData: SliceData[] = useMemo(() => {
    const items: SliceData[] = [];
    (Object.entries(selections) as [CategoryType, Product | undefined][]).forEach(
      ([cat, prod]) => {
        if (prod && prod.price > 0) {
          items.push({
            category: cat,
            label: CATEGORY_NAMES[cat] || cat,
            price: prod.price,
            color: CATEGORY_COLORS[cat] || '#10b981',
            percentage: totalPrice > 0 ? (prod.price / totalPrice) * 100 : 0,
          });
        }
      }
    );
    // Sort descending by price
    return items.sort((a, b) => b.price - a.price);
  }, [selections, totalPrice]);

  const budgetUtilizationPct = useMemo(() => {
    if (!targetBudget || targetBudget <= 0) return 0;
    return Math.round((totalPrice / targetBudget) * 100);
  }, [totalPrice, targetBudget]);

  const budgetRemaining = useMemo(() => {
    return Math.max(0, targetBudget - totalPrice);
  }, [totalPrice, targetBudget]);

  // Render D3 Visualization
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous drawing

    const width = 280;
    const height = 220;
    const margin = 10;

    if (chartData.length === 0) {
      // Draw empty placeholder ring
      const g = svg
        .attr('viewBox', `0 0 ${width} ${height}`)
        .append('g')
        .attr('transform', `translate(${width / 2}, ${height / 2})`);

      const arc = d3
        .arc()
        .innerRadius(65)
        .outerRadius(85)
        .startAngle(0)
        .endAngle(2 * Math.PI);

      g.append('path')
        .attr('d', arc as any)
        .attr('fill', '#ffffff0d')
        .attr('stroke', '#ffffff1a')
        .attr('stroke-width', 1);

      g.append('text')
        .attr('text-anchor', 'middle')
        .attr('dy', '-0.2em')
        .attr('fill', '#ffffff66')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .text('NO PARTS YET');

      g.append('text')
        .attr('text-anchor', 'middle')
        .attr('dy', '1.2em')
        .attr('fill', '#ffffff33')
        .attr('font-size', '9px')
        .text('Select parts to render');

      return;
    }

    if (chartType === 'donut') {
      const radius = Math.min(width, height) / 2 - margin;

      const g = svg
        .attr('viewBox', `0 0 ${width} ${height}`)
        .append('g')
        .attr('transform', `translate(${width / 2}, ${height / 2})`);

      const pie = d3
        .pie<SliceData>()
        .value((d) => d.price)
        .sort(null)
        .padAngle(0.03);

      const arc = d3
        .arc<d3.PieArcDatum<SliceData>>()
        .innerRadius(radius * 0.62)
        .outerRadius(radius * 0.92)
        .cornerRadius(4);

      const hoverArc = d3
        .arc<d3.PieArcDatum<SliceData>>()
        .innerRadius(radius * 0.58)
        .outerRadius(radius * 0.98)
        .cornerRadius(6);

      const arcs = g.selectAll('.arc').data(pie(chartData)).enter().append('g').attr('class', 'arc');

      // Draw slices with animated entrance
      arcs
        .append('path')
        .attr('d', arc as any)
        .attr('fill', (d) => d.data.color)
        .attr('stroke', '#0a0a0a')
        .attr('stroke-width', 2)
        .style('cursor', 'pointer')
        .style('transition', 'all 0.2s ease')
        .on('mouseover', function (event, d) {
          d3.select(this)
            .transition()
            .duration(150)
            .attr('d', hoverArc as any)
            .attr('filter', 'brightness(1.2)');
          setHoveredData(d.data);
        })
        .on('mouseout', function () {
          d3.select(this)
            .transition()
            .duration(150)
            .attr('d', arc as any)
            .attr('filter', 'none');
          setHoveredData(null);
        })
        .on('click', (event, d) => {
          if (onSelectCategory) {
            onSelectCategory(d.data.category);
          }
        });

      // Center Text (Total / Hover summary)
      const centerG = g.append('g').attr('text-anchor', 'middle');

      if (hoveredData) {
        centerG
          .append('text')
          .attr('dy', '-0.6em')
          .attr('fill', hoveredData.color)
          .attr('font-size', '11px')
          .attr('font-weight', 'bold')
          .text(hoveredData.label.toUpperCase());

        centerG
          .append('text')
          .attr('dy', '0.6em')
          .attr('fill', '#ffffff')
          .attr('font-size', '14px')
          .attr('font-weight', 'bold')
          .attr('font-family', 'monospace')
          .text(formatCompactPrice(hoveredData.price, currency));

        centerG
          .append('text')
          .attr('dy', '1.8em')
          .attr('fill', '#ffffff80')
          .attr('font-size', '9px')
          .text(`${hoveredData.percentage.toFixed(1)}% of total`);
      } else {
        centerG
          .append('text')
          .attr('dy', '-0.7em')
          .attr('fill', '#ffffff80')
          .attr('font-size', '9px')
          .attr('font-weight', 'bold')
          .text('TOTAL BUILD');

        centerG
          .append('text')
          .attr('dy', '0.5em')
          .attr('fill', '#10b981')
          .attr('font-size', '15px')
          .attr('font-weight', 'bold')
          .attr('font-family', 'monospace')
          .text(formatCompactPrice(totalPrice, currency));

        centerG
          .append('text')
          .attr('dy', '1.8em')
          .attr('fill', budgetUtilizationPct > 100 ? '#f87171' : '#ffffff66')
          .attr('font-size', '9px')
          .text(`${budgetUtilizationPct}% of ${formatCompactPrice(targetBudget, currency)}`);
      }
    } else {
      // Horizontal Stacked Bar Layout
      const barHeight = 28;
      const barY = height / 2 - barHeight / 2;
      const barWidth = width - margin * 2;

      const g = svg
        .attr('viewBox', `0 0 ${width} ${height}`)
        .append('g')
        .attr('transform', `translate(${margin}, 0)`);

      const totalValue = Math.max(totalPrice, targetBudget);
      const xScale = d3.scaleLinear().domain([0, totalValue]).range([0, barWidth]);

      // Draw budget limit background line
      g.append('rect')
        .attr('x', 0)
        .attr('y', barY)
        .attr('width', barWidth)
        .attr('height', barHeight)
        .attr('rx', 8)
        .attr('fill', '#ffffff08')
        .attr('stroke', '#ffffff20')
        .attr('stroke-width', 1);

      // Draw stacked segments
      let currentX = 0;
      chartData.forEach((item) => {
        const segWidth = xScale(item.price);

        g.append('rect')
          .attr('x', currentX)
          .attr('y', barY)
          .attr('width', Math.max(0, segWidth))
          .attr('height', barHeight)
          .attr('rx', 4)
          .attr('fill', item.color)
          .style('cursor', 'pointer')
          .style('transition', 'filter 0.15s ease')
          .on('mouseover', function () {
            d3.select(this).attr('filter', 'brightness(1.3)');
            setHoveredData(item);
          })
          .on('mouseout', function () {
            d3.select(this).attr('filter', 'none');
            setHoveredData(null);
          })
          .on('click', () => {
            if (onSelectCategory) {
              onSelectCategory(item.category);
            }
          });

        currentX += segWidth;
      });

      // Budget threshold marker
      if (targetBudget > 0) {
        const targetX = xScale(targetBudget);
        g.append('line')
          .attr('x1', targetX)
          .attr('y1', barY - 10)
          .attr('x2', targetX)
          .attr('y2', barY + barHeight + 10)
          .attr('stroke', '#f59e0b')
          .attr('stroke-width', 2)
          .attr('stroke-dasharray', '4,3');

        g.append('text')
          .attr('x', targetX)
          .attr('y', barY - 14)
          .attr('text-anchor', 'middle')
          .attr('fill', '#f59e0b')
          .attr('font-size', '9px')
          .attr('font-weight', 'bold')
          .text(`BUDGET ${formatCompactPrice(targetBudget, currency)}`);
      }

      // Hover status text
      const statusY = barY + barHeight + 35;
      if (hoveredData) {
        g.append('text')
          .attr('x', barWidth / 2)
          .attr('y', statusY)
          .attr('text-anchor', 'middle')
          .attr('fill', hoveredData.color)
          .attr('font-size', '11px')
          .attr('font-weight', 'bold')
          .text(`${hoveredData.label}: ${formatPrice(hoveredData.price, currency)} (${hoveredData.percentage.toFixed(1)}%)`);
      } else {
        g.append('text')
          .attr('x', barWidth / 2)
          .attr('y', statusY)
          .attr('text-anchor', 'middle')
          .attr('fill', '#ffffff80')
          .attr('font-size', '10px')
          .text(`Spent: ${formatCompactPrice(totalPrice, currency)} / Left: ${formatCompactPrice(budgetRemaining, currency)}`);
      }
    }
  }, [chartData, chartType, totalPrice, targetBudget, currency, hoveredData, budgetUtilizationPct, budgetRemaining, onSelectCategory]);

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-3.5 space-y-3">
      {/* Header & Controls */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <PieChart className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-white uppercase tracking-wider text-[11px]">
            D3 Budget Breakdown
          </span>
        </div>

        {/* Chart View Switcher */}
        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/10 shrink-0 overflow-x-auto whitespace-nowrap">
          <button
            onClick={() => setChartType('donut')}
            className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer flex items-center gap-1 ${
              chartType === 'donut'
                ? 'bg-emerald-500 text-black shadow-sm'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <PieChart className="w-3 h-3" />
            <span>Donut</span>
          </button>
          <button
            onClick={() => setChartType('bar')}
            className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer flex items-center gap-1 ${
              chartType === 'bar'
                ? 'bg-emerald-500 text-black shadow-sm'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3 h-3" />
            <span>Bar</span>
          </button>
        </div>
      </div>

      {/* SVG Canvas Area */}
      <div className="relative flex justify-center items-center py-1">
        <svg ref={svgRef} className="w-full max-w-[280px] h-[220px] overflow-visible" />
      </div>

      {/* Categorical Breakdown Swatch Pills */}
      {chartData.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between text-[10px] text-white/50 font-mono">
            <span>CATEGORY ALLOCATION</span>
            <span>% SHARE</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
            {chartData.map((item) => (
              <button
                key={item.category}
                onClick={() => onSelectCategory && onSelectCategory(item.category)}
                onMouseEnter={() => setHoveredData(item)}
                onMouseLeave={() => setHoveredData(null)}
                className={`p-1.5 rounded-lg border text-[10px] flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                  hoveredData?.category === item.category
                    ? 'bg-white/10 border-white/30 text-white'
                    : 'bg-black/40 border-white/5 text-white/70 hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium">{item.label}</span>
                </div>
                <span className="font-mono font-bold text-white shrink-0">
                  {formatCompactPrice(item.price, currency)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
