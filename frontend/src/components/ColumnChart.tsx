import { useState } from 'react'

export interface ChartSeries {
  name: string
  /** Biến CSS chứa màu của chuỗi này (màu đổi theo chế độ sáng / tối, khai báo trong index.css) */
  color: string
}

export interface ChartPoint {
  /** Nhãn ngắn dưới trục ngang, ví dụ "05/10" */
  label: string
  /** Nhãn đầy đủ trong khung chú thích khi rê chuột, ví dụ "05/10/2026" */
  title: string
  /** Giá trị của từng chuỗi, cùng thứ tự với series */
  values: number[]
}

/**
 * Các mốc của trục dọc, từ 0 lên: bước là số tròn và nguyên (không ra kiểu "2,5 tin"), tối đa 4 khoảng.
 * Số liệu nhỏ (từ 4 trở xuống) vẫn đủ 0 đến 4 để một cột đơn lẻ không cao kịch khung.
 */
function niceTicks(max: number) {
  if (max <= 4) return [0, 1, 2, 3, 4]
  const raw = max / 4
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = [1, 2, 2.5, 3, 4, 5, 6, 8, 10].map(s => s * pow).find(s => s >= raw && Number.isInteger(s))!
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}

/**
 * Biểu đồ cột theo thời gian, vẽ bằng HTML thuần. Một chuỗi thì mỗi kỳ một cột; nhiều chuỗi thì xếp chồng
 * trong cùng một cột (có chú giải phía trên). Rê chuột hoặc dùng phím Tab tới một cột để xem số liệu của kỳ đó.
 * Chỉ dùng một trục dọc: hai đại lượng khác đơn vị thì vẽ thành hai biểu đồ riêng.
 */
export default function ColumnChart({ points, series, format = v => v.toLocaleString('vi-VN'), empty = 'Không có số liệu trong kỳ này.', height = 176, valueLabels = false }: {
  points: ChartPoint[]
  series: ChartSeries[]
  format?: (value: number) => string
  empty?: string
  /** Chiều cao vùng vẽ (px) */
  height?: number
  /** Ghi số trên đầu cột: mọi cột có số liệu nếu ít, nhiều cột quá thì chỉ cột cao nhất gần đây nhất */
  valueLabels?: boolean
}) {
  const [active, setActive] = useState<number | null>(null)
  const totals = points.map(p => p.values.reduce((a, b) => a + b, 0))
  const max = Math.max(0, ...totals)
  if (max === 0) return <p className="py-10 text-center text-sm text-slate-500">{empty}</p>

  const ticks = niceTicks(max)
  const top = ticks[ticks.length - 1]
  // Nhãn trục ngang: hiện thưa ra để không chồng lên nhau, tối đa khoảng 6 nhãn (vừa cả màn hình điện thoại).
  // Đếm từ kỳ cuối ngược về để kỳ mới nhất luôn có nhãn
  const every = Math.ceil(points.length / 6)
  const hovered = active != null ? points[active] : null
  const peak = totals.lastIndexOf(max)
  const few = totals.filter(t => t > 0).length <= 7

  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          {series.map(s => (
            <li key={s.name} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: `var(${s.color})` }} />{s.name}
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2 pt-2">
        {/* Trục dọc: chữ căn phải, mỗi số nằm ngang đường lưới của nó */}
        <div className="relative text-right text-xs tabular-nums text-slate-500" style={{ height }}>
          {/* Số dài nhất, ẩn đi, chỉ để giữ chỗ cho bề rộng cột trục */}
          <span className="invisible leading-none whitespace-nowrap">{format(top)}</span>
          {ticks.map(t => (
            <span key={t} className="absolute right-0 -translate-y-1/2 leading-none whitespace-nowrap" style={{ top: `${(1 - t / top) * 100}%` }}>{format(t)}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height }} onMouseLeave={() => setActive(null)}>
            {/* Đường lưới mờ ở từng mốc, đường đáy đậm hơn */}
            {ticks.map(t => (
              <div key={t} className={`absolute inset-x-0 border-t ${t === 0 ? 'border-slate-300' : 'border-slate-200'}`} style={{ top: `${(1 - t / top) * 100}%` }} />
            ))}

            <div className="absolute inset-0 flex">
              {points.map((p, i) => (
                <div
                  key={p.title}
                  tabIndex={0}
                  role="img"
                  aria-label={`${p.title}: ${series.map((s, k) => `${s.name} ${format(p.values[k])}`).join(', ')}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className={`flex h-full min-w-0 flex-1 items-end justify-center outline-none ${active === i ? 'bg-slate-100' : ''}`}
                >
                  {/* Cột: tối đa 24px, các đoạn xếp chồng cách nhau 2px, chỉ bo tròn đầu trên */}
                  <div className="relative flex w-3/5 max-w-6 flex-col-reverse gap-0.5" style={{ height: `${(totals[i] / top) * 100}%` }}>
                    {valueLabels && totals[i] > 0 && (few || i === peak) && (
                      <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-xs leading-none font-semibold tabular-nums text-slate-700">{format(totals[i])}</span>
                    )}
                    {p.values.map((v, k) => v > 0 && (
                      <div
                        key={series[k].name}
                        className="min-h-0.5 last:rounded-t"
                        style={{ flexGrow: v, flexBasis: 0, background: `var(${series[k].color})` }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {hovered && active != null && (
              <div
                className="pointer-events-none absolute bottom-full z-10 mb-1 w-max max-w-56 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
                style={
                  // Gần mép trái / phải thì căn theo mép, để khung chú thích không tràn ra ngoài biểu đồ
                  active < points.length * 0.25 ? { left: 0 }
                    : active > points.length * 0.75 ? { right: 0 }
                    : { left: `${((active + 0.5) / points.length) * 100}%`, transform: 'translateX(-50%)' }
                }
              >
                <p className="font-semibold text-slate-900">{hovered.title}</p>
                {series.map((s, k) => (
                  <p key={s.name} className="mt-1 flex items-center gap-1.5 text-slate-600">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: `var(${s.color})` }} />
                    <span className="flex-1">{s.name}</span>
                    <b className="tabular-nums text-slate-900">{format(hovered.values[k])}</b>
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="mt-1.5 flex text-xs text-slate-500">
            {points.map((p, i) => (
              <span key={p.title} className="min-w-0 flex-1 text-center whitespace-nowrap">
                {(points.length - 1 - i) % every === 0 ? p.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
