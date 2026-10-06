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
 * Mốc trên cùng của trục dọc: số tròn nhỏ nhất không nhỏ hơn value (2, 4, 6, 8, 10, 20, 30, 40, 50...),
 * chọn sao cho mốc giữa (một nửa) cũng là số nguyên, không ra kiểu "12,5 tin".
 */
function niceCeil(value: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(value, 1))))
  const steps = pow === 1 ? [2, 4, 6, 8, 10] : [1, 2, 3, 4, 5, 6, 8, 10]
  return steps.find(s => s * pow >= value)! * pow
}

/**
 * Biểu đồ cột theo thời gian, vẽ bằng HTML thuần. Một chuỗi thì mỗi kỳ một cột; nhiều chuỗi thì xếp chồng
 * trong cùng một cột (có chú giải phía trên). Rê chuột hoặc dùng phím Tab tới một cột để xem số liệu của kỳ đó.
 * Chỉ dùng một trục dọc: hai đại lượng khác đơn vị thì vẽ thành hai biểu đồ riêng.
 */
export default function ColumnChart({ points, series, format = v => v.toLocaleString('vi-VN'), empty = 'Không có số liệu trong kỳ này.' }: {
  points: ChartPoint[]
  series: ChartSeries[]
  format?: (value: number) => string
  empty?: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const totals = points.map(p => p.values.reduce((a, b) => a + b, 0))
  const max = Math.max(0, ...totals)
  if (max === 0) return <p className="py-10 text-center text-sm text-slate-500">{empty}</p>

  const top = niceCeil(max)
  const ticks = [top, top / 2, 0]
  // Nhãn trục ngang: hiện thưa ra để không chồng lên nhau, tối đa khoảng 6 nhãn (vừa cả màn hình điện thoại)
  const every = Math.ceil(points.length / 6)
  const hovered = active != null ? points[active] : null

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

      <div className="flex gap-2">
        {/* Trục dọc: ba mốc, chữ căn phải, không vẽ đường trục */}
        <div className="flex h-44 flex-col justify-between text-right text-xs tabular-nums text-slate-500">
          {ticks.map(t => <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0 leading-none">{format(t)}</span>)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-44" onMouseLeave={() => setActive(null)}>
            {/* Đường lưới mờ ở ba mốc */}
            {[0, 50, 100].map(pos => (
              <div key={pos} className="absolute inset-x-0 border-t border-slate-200" style={{ top: `${pos}%` }} />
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
                  <div className="flex w-3/5 max-w-6 flex-col-reverse gap-0.5" style={{ height: `${(totals[i] / top) * 100}%` }}>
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
                {i % every === 0 ? p.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
