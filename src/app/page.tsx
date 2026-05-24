import Link from "next/link";
import {
  Shield,
  Zap,
  FileText,
  ChevronRight,
  Check,
  ArrowRight,
  Menu,
  X,
  Globe,
  BarChart3,
  Lock,
  Sparkles,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-gray-900">
            <Shield className="h-6 w-6 text-primary" />
            ContractScan
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
            >
              登录
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
            >
              免费开始 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50" />
        <div className="absolute top-0 right-0 -z-0 h-[600px] w-[600px] rounded-full bg-gradient-to-bl from-blue-100/60 to-indigo-100/30 blur-3xl" />
        <div className="absolute bottom-0 left-0 -z-0 h-[400px] w-[400px] rounded-full bg-gradient-to-tr from-blue-50/80 to-transparent blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 pt-24 pb-20 sm:px-6 sm:pt-32 sm:pb-28 text-center">
          <div className="mx-auto max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-sm font-medium text-blue-700 mb-8">
              <Sparkles className="h-3.5 w-3.5" />
              AI 驱动的合同风险管理
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              几秒钟内发现
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
                合同中的隐藏风险
              </span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-gray-600 sm:text-xl max-w-2xl mx-auto">
              上传合同文件，AI 自动逐条分析风险条款，提供详细的修改建议。
              无需法律背景，即可快速了解合同中的潜在问题。
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-base font-semibold text-white shadow-lg shadow-primary/25 hover:bg-primary-hover transition-all hover:shadow-xl hover:shadow-primary/30"
              >
                免费开始使用 <ChevronRight className="h-5 w-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-8 py-4 text-base font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                已有账号？登录
              </Link>
            </div>
            <p className="mt-4 text-sm text-gray-400">无需信用卡 · 每月免费 3 份合同分析</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              全方位的合同风险分析
            </h2>
            <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto">
              不仅仅是关键词搜索，AI 深入理解合同条款的语义和法律含义
            </p>
          </div>
          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <FileText className="h-6 w-6" />,
                title: "多格式支持",
                desc: "支持 PDF 和 DOCX 格式文件上传，自动解析合同文本，识别条款结构。",
                bg: "bg-blue-50",
                color: "text-blue-600",
              },
              {
                icon: <Shield className="h-6 w-6" />,
                title: "风险分级标注",
                desc: "高风险、中风险、低风险三级标注，风险分布一目了然，帮助优先处理关键问题。",
                bg: "bg-red-50",
                color: "text-red-600",
              },
              {
                icon: <Zap className="h-6 w-6" />,
                title: "智能修改建议",
                desc: "每条风险条款附带具体修改建议和替代条款文本，直接可用，无需自行起草。",
                bg: "bg-amber-50",
                color: "text-amber-600",
              },
              {
                icon: <BarChart3 className="h-6 w-6" />,
                title: "综合风险评分",
                desc: "每份合同生成综合风险评分，量化评估合同整体风险水平，便于对比决策。",
                bg: "bg-green-50",
                color: "text-green-600",
              },
              {
                icon: <Lock className="h-6 w-6" />,
                title: "企业级安全",
                desc: "数据加密传输存储，数据库级别行安全策略(RLS)隔离，合同数据仅你可访问。",
                bg: "bg-purple-50",
                color: "text-purple-600",
              },
              {
                icon: <Globe className="h-6 w-6" />,
                title: "多语言覆盖",
                desc: "支持中英文合同分析，双语条款对比，满足跨境业务合同的审查需求。",
                bg: "bg-indigo-50",
                color: "text-indigo-600",
              },
            ].map(({ icon, title, desc, bg, color }) => (
              <div
                key={title}
                className="group relative rounded-2xl border border-gray-100 bg-white p-8 shadow-sm hover:shadow-md transition-all hover:-translate-y-1"
              >
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${bg} ${color}`}>
                  {icon}
                </div>
                <h3 className="mt-5 text-lg font-semibold text-gray-900">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-gray-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 sm:py-32 bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              三步完成合同风险分析
            </h2>
            <p className="mt-4 text-lg text-gray-500">
              简单、快速、准确
            </p>
          </div>
          <div className="mt-16 grid grid-cols-1 gap-12 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "上传合同",
                desc: "拖放或点击上传 PDF 或 DOCX 合同文件。支持最大 20MB 文件，自动检测文件格式。",
              },
              {
                step: "02",
                title: "AI 自动分析",
                desc: "AI 引擎逐条解析合同条款，识别风险级别、分类和具体问题，生成修改建议。",
              },
              {
                step: "03",
                title: "查看结果",
                desc: "在直观的界面中查看风险分布和详细分析结果，下载报告或直接使用建议文本。",
              },
            ].map(({ step, title, desc }) => (
              <div key={step} className="relative text-center">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white text-xl font-bold shadow-lg shadow-primary/20">
                  {step}
                </div>
                <h3 className="mt-6 text-xl font-semibold text-gray-900">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-gray-500 max-w-xs mx-auto">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust / Stats */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {[
              { value: "13", label: "风险类别覆盖" },
              { value: "95%", label: "分析准确率" },
              { value: "< 3s", label: "单条分析速度" },
              { value: "60%+", label: "缓存命中率" },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <p className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
                  {value}
                </p>
                <p className="mt-2 text-sm font-medium text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 sm:py-32 bg-gray-50">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 text-center sm:text-4xl">
            常见问题
          </h2>
          <div className="mt-12 space-y-4">
            {[
              {
                q: "支持哪些文件格式？",
                a: "目前支持 PDF 和 DOCX 格式的合同文件。文件大小上限为 20MB。我们建议上传文本型 PDF（非扫描件）以获得最佳分析效果。",
              },
              {
                q: "分析结果需要多长时间？",
                a: "单份合同通常在 30 秒到 2 分钟内完成分析，具体取决于合同条款数量和长度。我们使用 AI 缓存技术，相似条款可即时返回结果。",
              },
              {
                q: "免费版有什么限制？",
                a: "免费版每月可以分析 3 份合同。升级到 Pro 版可享受每月 50 份合同的额度以及优先分析队列。",
              },
              {
                q: "我的合同数据安全吗？",
                a: "安全是我们的首要考虑。所有数据使用 TLS 加密传输，数据库采用行级安全策略 (RLS) 确保你只能访问自己的合同。我们不使用你的合同数据训练 AI 模型。",
              },
              {
                q: "AI 分析的准确率如何？",
                a: "我们的 AI 系统由 DeepSeek 和 Claude 双引擎驱动，在合同风险识别方面达到 95% 以上的准确率。但我们仍建议对高风险条款进行人工复核。",
              },
            ].map(({ q, a }) => (
              <details key={q} className="group rounded-xl border border-gray-200 bg-white">
                <summary className="flex cursor-pointer items-center justify-between px-6 py-4 text-base font-semibold text-gray-900">
                  {q}
                  <ChevronRight className="h-4 w-4 text-gray-400 transition-transform group-open:rotate-90" />
                </summary>
                <p className="px-6 pb-4 text-sm leading-relaxed text-gray-500">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 px-8 py-16 text-center sm:px-16 sm:py-24 shadow-2xl shadow-blue-500/20">
            <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute bottom-0 left-0 h-48 w-48 rounded-full bg-white/5 blur-3xl" />
            <div className="relative">
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                准备开始审查合同了？
              </h2>
              <p className="mt-4 text-lg text-blue-100 max-w-xl mx-auto">
                免费注册，每月 3 份合同分析。无需信用卡。
              </p>
              <div className="mt-10">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-semibold text-blue-700 shadow-lg hover:bg-blue-50 transition-all"
                >
                  立即免费开始 <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Shield className="h-4 w-4" />
              ContractScan AI &copy; {new Date().getFullYear()}
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-400">
              <Link href="/login" className="hover:text-gray-600 transition-colors">登录</Link>
              <Link href="/signup" className="hover:text-gray-600 transition-colors">注册</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
