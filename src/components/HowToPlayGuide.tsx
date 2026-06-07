import type { ReactNode } from 'react'

export function HowToPlayGuide() {
  return (
    <div className="grid gap-5 text-stone-800">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="text-lg font-black text-stone-950">Mục tiêu của trò chơi</h3>
        <p className="mt-2 text-sm font-semibold leading-6">
          Kiếm nhiều xu nhất bằng cách đọc tình thế cuộc đua, lấy vé cược chặng hợp lý và
          mạnh dạn đặt cược chung cuộc. Lạc đà chạy nhanh rất quan trọng, nhưng chồng lạc đà
          có thể đảo ngược mọi dự đoán.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <CoinChip label="+ xu" />
          <CoinChip label="nhiều xu nhất thắng" />
        </div>
      </section>

      <GuideGrid>
        <GuideSection title="Lượt của bạn" icon={<ActionIcon />}>
          <p>Chọn một hành động, sau đó lượt chuyển sang người chơi tiếp theo.</p>
          <ul>
            <li>Tung xúc xắc.</li>
            <li>Lấy vé cược chặng.</li>
            <li>Cược lạc đà thắng chung cuộc.</li>
            <li>Cược lạc đà về cuối chung cuộc.</li>
          </ul>
          <ExampleText>Ví dụ: Mai lấy vé cược chặng Đỏ +5, rồi lượt của Mai kết thúc.</ExampleText>
        </GuideSection>

        <GuideSection title="Tung xúc xắc" icon={<DiceExample />}>
          <p>Một trong bảy xúc xắc còn lại được chọn ngẫu nhiên và đi 1, 2 hoặc 3 ô.</p>
          <p>Mỗi lạc đà hoặc lừa chỉ di chuyển một lần trong mỗi chặng. Người tung nhận 1 xu.</p>
          <ExampleText>Ví dụ: Xanh Dương ra 2, đi hai ô và người tung nhận +1 xu.</ExampleText>
        </GuideSection>

        <GuideSection title="Lừa đi ngược" icon={<DonkeyExample />}>
          <p>Hai chú lừa bắt đầu ở ô 16 và luôn di chuyển ngược về phía ô 0.</p>
          <p>Lừa không được xếp hạng và không thể thắng, nhưng sẽ kéo mọi quân đang chồng phía trên đi lùi cùng.</p>
          <ExampleText>Ví dụ: Đỏ đứng trên Lừa Đen. Khi Lừa Đen lùi 2 ô, Đỏ cũng bị kéo lùi 2 ô.</ExampleText>
        </GuideSection>

        <GuideSection title="Chồng lạc đà" icon={<StackExample />}>
          <p>Lạc đà có thể đứng chồng lên nhau. Trên cùng một ô, lạc đà phía trên được xếp hạng cao hơn.</p>
          <p>Nếu một lạc đà phía dưới di chuyển, nó kéo theo mọi lạc đà đứng phía trên.</p>
          <ExampleText>
            Ví dụ: Đỏ nằm dưới Xanh Dương. Nếu Đỏ đi, Xanh Dương đi theo. Nếu Xanh Dương đi, Đỏ ở lại.
          </ExampleText>
        </GuideSection>

        <GuideSection title="Cược chặng" icon={<TicketExample />}>
          <p>Cược chặng dự đoán lạc đà nào sẽ dẫn đầu khi chặng hiện tại kết thúc.</p>
          <p>Hạng nhất nhận đúng giá trị vé. Hạng nhì nhận +1. Hạng ba trở xuống mất 1 xu.</p>
          <ExampleText>
            Ví dụ: Vé Xanh Lá +3 cho +3 nếu Xanh Lá dẫn đầu, +1 nếu về nhì, hoặc -1 nếu thấp hơn.
          </ExampleText>
        </GuideSection>

        <GuideSection title="Cược chung cuộc" icon={<FinalBetExample />}>
          <p>Cược thắng và cược thua chung cuộc được giữ nửa bí mật cho đến khi cuộc đua kết thúc.</p>
          <p>Cược đúng càng sớm càng nhiều xu. Mỗi cược sai mất 1 xu.</p>
          <ExampleText>
            Ví dụ: Cược thắng chung cuộc đúng đầu tiên được +8. Các cược đúng sau đó nhận ít hơn.
          </ExampleText>
        </GuideSection>

        <GuideSection title="Hết chặng" icon={<LegEndExample />}>
          <p>Một chặng kết thúc sau khi cả bảy xúc xắc, gồm năm lạc đà và hai chú lừa, đã được tung.</p>
          <p>Cược chặng được tính điểm, xúc xắc trở lại tháp và chặng mới bắt đầu.</p>
          <ExampleText>Ví dụ: Sau khi Tím được tung, mọi xúc xắc đã dùng nên bắt đầu tính điểm chặng.</ExampleText>
        </GuideSection>

        <GuideSection title="Hết cuộc đua" icon={<FinishExample />}>
          <p>Cuộc đua kết thúc khi bất kỳ lạc đà nào chạm hoặc vượt vạch đích.</p>
          <p>Cược chặng còn hiệu lực được tính trước, sau đó mở và tính cược chung cuộc.</p>
          <ExampleText>Ví dụ: Vàng vượt ô 16. Tính chặng, mở cược chung cuộc rồi trao chiến thắng cho người nhiều xu nhất.</ExampleText>
        </GuideSection>

        <GuideSection title="Mẹo chiến thuật" icon={<StrategyExample />}>
          <p>Hãy nhìn thứ tự chồng, không chỉ khoảng cách. Lạc đà phía dưới có thể kéo cả nhóm lên trước.</p>
          <p>Vé sớm rủi ro hơn nhưng giá trị cao hơn. Cược về cuối rất mạnh khi một lạc đà bị kẹt dưới chồng.</p>
          <ExampleText>Mẹo: Lạc đà ở trên cùng một chồng đôi khi an toàn hơn lạc đà đứng trước một ô.</ExampleText>
        </GuideSection>
      </GuideGrid>
    </div>
  )
}

function GuideGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 md:grid-cols-2">{children}</div>
}

function GuideSection({
  title,
  icon,
  children,
}: {
  title: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-3">
        {icon}
        <h3 className="text-lg font-black text-stone-950">{title}</h3>
      </div>
      <div className="grid gap-2 text-sm font-semibold leading-6">{children}</div>
    </section>
  )
}

function ExampleText({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-amber-100 p-3 text-sm font-black text-orange-950">{children}</p>
}

function CoinChip({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-amber-300 px-3 py-1 text-sm font-black text-stone-950 shadow-sm">
      {label}
    </span>
  )
}

function ActionIcon() {
  return (
    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-stone-950 text-sm font-black text-amber-100">
      1
    </div>
  )
}

function DiceExample() {
  return (
    <div className="flex h-12 w-12 items-center justify-center gap-1 rounded-2xl bg-orange-200">
      <span className="h-3 w-3 rounded-full bg-red-500" />
      <span className="rounded bg-white px-1.5 py-1 text-sm font-black">2</span>
    </div>
  )
}

function StackExample() {
  return (
    <div className="flex h-12 w-12 flex-col-reverse items-center justify-center gap-0.5 rounded-2xl bg-amber-100">
      <MiniCamel colorClass="bg-red-500" />
      <MiniCamel colorClass="bg-blue-500" />
      <MiniCamel colorClass="bg-yellow-400" />
    </div>
  )
}

function DonkeyExample() {
  return (
    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-stone-200">
      <img className="h-10 w-10 object-contain" src="/donkey_black.png" alt="" />
    </div>
  )
}

function TicketExample() {
  return (
    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-200">
      <div className="rounded-lg bg-white px-2 py-1 text-sm font-black shadow-sm">+5</div>
    </div>
  )
}

function FinalBetExample() {
  return (
    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-purple-100">
      <div className="h-7 w-9 rounded-lg bg-purple-600 shadow-sm" />
    </div>
  )
}

function LegEndExample() {
  return (
    <div className="flex h-12 w-12 flex-wrap items-center justify-center gap-1 rounded-2xl bg-emerald-100">
      {['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-400', 'bg-purple-500'].map(
        (colorClass) => (
          <span key={colorClass} className={`h-3 w-3 rounded-full ${colorClass}`} />
        ),
      )}
    </div>
  )
}

function FinishExample() {
  return (
    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[repeating-linear-gradient(45deg,#fff_0_6px,#facc15_6px_12px)]">
      <span className="rounded-full bg-stone-950 px-2 py-1 text-xs font-black text-amber-100">
        16
      </span>
    </div>
  )
}

function StrategyExample() {
  return (
    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-100">
      <div className="flex items-end gap-1">
        <MiniCamel colorClass="bg-green-500" />
        <div className="flex flex-col-reverse gap-0.5">
          <MiniCamel colorClass="bg-purple-500" />
          <MiniCamel colorClass="bg-red-500" />
        </div>
      </div>
    </div>
  )
}

function MiniCamel({ colorClass }: { colorClass: string }) {
  return (
    <span className={`relative h-3 w-6 rounded-full border border-stone-900 ${colorClass}`}>
      <span className="absolute -right-1 top-0 h-2.5 w-2.5 rounded-full border border-stone-900 bg-inherit" />
    </span>
  )
}
