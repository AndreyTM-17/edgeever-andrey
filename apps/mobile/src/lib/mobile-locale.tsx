import { enUS, zhCN, ptBR } from "@edgeever/shared/i18n";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  readMobileLocalePreference,
  writeMobileLocalePreference,
  type MobileLocalePreference,
} from "./preferences";

// zh-CN is treated as the source/master language; en-US and pt-BR are translation targets.
type SupportedMobileLocale = "zh-CN" | "en-US" | "pt-BR";
type TranslatedMobileLocale = Exclude<SupportedMobileLocale, "zh-CN">;

type MobileLocaleContextValue = {
  preference: MobileLocalePreference;
  resolvedLocale: SupportedMobileLocale;
  setPreference: (preference: MobileLocalePreference) => void;
  translate: (value: string) => string;
};

type TranslationPair = { source: string; target: string; pattern?: RegExp; placeholders?: string[] };

// Ad hoc strings that live only in the mobile client (not present in @edgeever/shared/i18n),
// keyed by target locale.
const mobileOnlyTranslations: Record<TranslatedMobileLocale, Map<string, string>> = {
  "en-US": new Map([
    ["返回", "Back"],
    ["关闭对话框", "Close dialog"],
    ["切换到深色模式", "Switch to dark mode"],
    ["切换到浅色模式", "Switch to light mode"],
    ["完成编辑", "Finish editing"],
    ["完成新建笔记", "Finish creating note"],
    ["Markdown 源代码编辑", "Edit Markdown source"],
    ["资源", "Resources"],
    ["笔记列表操作", "Note list actions"],
    ["搜索", "Search"],
    ["搜索标题、正文或标签", "Search titles, content, or tags"],
    ["输入关键词开始搜索", "Enter a keyword to search"],
    ["搜索本机同步缓存，结果会即时显示", "Search the local synced cache with instant results"],
    ["笔记操作", "Note actions"],
    ["加载失败", "Failed to load"],
    ["请稍后重试", "Please try again later"],
    ["重试", "Retry"],
    ["图片上传失败", "Image upload failed"],
    ["请检查网络连接后重试", "Check your connection and try again"],
    ["退出新建笔记？", "Exit the new note?"],
    ["内容已自动保存为本地草稿，下次新建时会继续恢复。", "The content is saved as a local draft and will be restored the next time you create a note."],
    ["继续编辑", "Keep editing"],
    ["放弃草稿", "Discard draft"],
    ["保留并退出", "Keep and exit"],
    ["丢弃本地变更？", "Discard local changes?"],
    ["此操作会移除这条待同步记录，不会修改服务端笔记。", "This removes the queued local change without modifying the server note."],
    ["丢弃", "Discard"],
    ["正在同步新笔记", "New note is syncing"],
    ["首次同步完成后即可上传本地图片；图片链接现在就可以直接粘贴到正文。", "Local images can be uploaded after the first sync. Image links can already be pasted into the note."],
    ["保存更改？", "Save changes?"],
    ["当前笔记有未保存修改。", "This note has unsaved changes."],
    ["放弃修改", "Discard changes"],
    ["无法打开资源", "Unable to open resource"],
    ["系统没有可用应用打开此链接。", "No installed app can open this link."],
    ["已删除笔记不能上传附件，请先恢复笔记", "Deleted notes cannot receive attachments. Restore the note first."],
    ["图片预览", "Image preview"],
    ["放大", "Zoom in"],
    ["缩小", "Zoom out"],
    ["上一张", "Previous image"],
    ["下一张", "Next image"],
    ["打开原文件", "Open original file"],
    ["密码已更新", "Password updated"],
    ["下次登录请使用新密码。", "Use the new password the next time you sign in."],
    ["编辑笔记", "Edit note"],
    ["所在笔记本", "Notebook"],
    ["笔记标题", "Note title"],
    ["笔记标签", "Note tags"],
    ["选择笔记本", "Choose notebook"],
    ["刷新 Token", "Refresh tokens"],
    ["Token 名称", "Token name"],
    ["没有正文预览", "No content preview"],
    ["原生运行时启动", "Native runtime startup"],
    ["启动至 JS 执行", "Launch to JavaScript execution"],
    ["启动至会话/缓存就绪", "Launch to session/cache ready"],
    ["启动至工作区首帧", "Launch to workspace first frame"],
    ["启动至列表数据就绪", "Launch to list data ready"],
    ["启动至交互空闲", "Launch to interaction idle"],
    ["最近一次本地编辑器启动", "Latest local editor startup"],
    ["暂不可用", "Unavailable"],
    ["尚未记录", "Not recorded"],
  ]),
  "pt-BR": new Map([
    ["返回", "Voltar"],
    ["关闭对话框", "Fechar diálogo"],
    ["切换到深色模式", "Mudar para o modo escuro"],
    ["切换到浅色模式", "Mudar para o modo claro"],
    ["完成编辑", "Concluir edição"],
    ["完成新建笔记", "Concluir criação da nota"],
    ["Markdown 源代码编辑", "Editar fonte Markdown"],
    ["资源", "Recursos"],
    ["笔记列表操作", "Ações da lista de notas"],
    ["搜索", "Buscar"],
    ["搜索标题、正文或标签", "Buscar títulos, conteúdo ou etiquetas"],
    ["输入关键词开始搜索", "Digite uma palavra-chave para buscar"],
    ["搜索本机同步缓存，结果会即时显示", "Busca no cache sincronizado local, com resultados instantâneos"],
    ["笔记操作", "Ações da nota"],
    ["加载失败", "Falha ao carregar"],
    ["请稍后重试", "Tente novamente mais tarde"],
    ["重试", "Tentar novamente"],
    ["图片上传失败", "Falha no envio da imagem"],
    ["请检查网络连接后重试", "Verifique sua conexão e tente novamente"],
    ["退出新建笔记？", "Sair da nova nota?"],
    ["内容已自动保存为本地草稿，下次新建时会继续恢复。", "O conteúdo foi salvo automaticamente como rascunho local e será restaurado na próxima vez que você criar uma nota."],
    ["继续编辑", "Continuar editando"],
    ["放弃草稿", "Descartar rascunho"],
    ["保留并退出", "Manter e sair"],
    ["丢弃本地变更？", "Descartar alterações locais?"],
    ["此操作会移除这条待同步记录，不会修改服务端笔记。", "Essa ação remove este registro pendente de sincronização sem modificar a nota no servidor."],
    ["丢弃", "Descartar"],
    ["正在同步新笔记", "Sincronizando nova nota"],
    ["首次同步完成后即可上传本地图片；图片链接现在就可以直接粘贴到正文。", "As imagens locais podem ser enviadas após a primeira sincronização; links de imagens já podem ser colados diretamente no corpo da nota."],
    ["保存更改？", "Salvar alterações?"],
    ["当前笔记有未保存修改。", "Esta nota tem alterações não salvas."],
    ["放弃修改", "Descartar alterações"],
    ["无法打开资源", "Não foi possível abrir o recurso"],
    ["系统没有可用应用打开此链接。", "Nenhum aplicativo instalado pode abrir este link."],
    ["已删除笔记不能上传附件，请先恢复笔记", "Notas excluídas não podem receber anexos. Restaure a nota primeiro."],
    ["图片预览", "Pré-visualização de imagem"],
    ["放大", "Aumentar zoom"],
    ["缩小", "Diminuir zoom"],
    ["上一张", "Imagem anterior"],
    ["下一张", "Próxima imagem"],
    ["打开原文件", "Abrir arquivo original"],
    ["密码已更新", "Senha atualizada"],
    ["下次登录请使用新密码。", "Use a nova senha na próxima vez que entrar."],
    ["编辑笔记", "Editar nota"],
    ["所在笔记本", "Caderno"],
    ["笔记标题", "Título da nota"],
    ["笔记标签", "Etiquetas da nota"],
    ["选择笔记本", "Escolher caderno"],
    ["刷新 Token", "Atualizar tokens"],
    ["Token 名称", "Nome do token"],
    ["没有正文预览", "Nenhuma prévia de conteúdo"],
    ["原生运行时启动", "Inicialização do runtime nativo"],
    ["启动至 JS 执行", "Inicialização até a execução do JavaScript"],
    ["启动至会话/缓存就绪", "Inicialização até sessão/cache prontos"],
    ["启动至工作区首帧", "Inicialização até o primeiro quadro do workspace"],
    ["启动至列表数据就绪", "Inicialização até os dados da lista estarem prontos"],
    ["启动至交互空闲", "Inicialização até a interação ociosa"],
    ["最近一次本地编辑器启动", "Última inicialização do editor local"],
    ["暂不可用", "Indisponível"],
    ["尚未记录", "Ainda não registrado"],
  ]),
};

const flattenStrings = (value: unknown, prefix = "", output = new Map<string, string>()) => {
  if (typeof value === "string") {
    output.set(prefix, value);
    return output;
  }
  if (!value || typeof value !== "object") {
    return output;
  }
  for (const [key, child] of Object.entries(value)) {
    flattenStrings(child, prefix ? `${prefix}.${key}` : key, output);
  }
  return output;
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const zhStrings = flattenStrings(zhCN);
const enStrings = flattenStrings(enUS);
const ptStrings = flattenStrings(ptBR);

const buildTranslationPairs = (targetStrings: Map<string, string>): TranslationPair[] =>
  Array.from(zhStrings.entries())
    .flatMap(([key, source]) => {
      const target = targetStrings.get(key);
      if (!target || source === target) {
        return [];
      }
      const placeholders: string[] = [];
      const patternSource = escapeRegExp(source).replace(/\\\{\\\{(\w+)\\\}\\\}/g, (_match, placeholder: string) => {
        placeholders.push(placeholder);
        return "(.+?)";
      });
      return [{ source, target, pattern: placeholders.length > 0 ? new RegExp(`^${patternSource}$`) : undefined, placeholders }];
    })
    .sort((left, right) => right.source.length - left.source.length);

const buildLookup = (targetStrings: Map<string, string>) => {
  const pairs = buildTranslationPairs(targetStrings);
  return {
    exact: new Map(pairs.filter((pair) => !pair.pattern).map((pair) => [pair.source, pair.target])),
    template: pairs.filter((pair) => pair.pattern),
  };
};

const sharedLookups: Record<TranslatedMobileLocale, { exact: Map<string, string>; template: TranslationPair[] }> = {
  "en-US": buildLookup(enStrings),
  "pt-BR": buildLookup(ptStrings),
};

const resolveSystemLocale = (): SupportedMobileLocale => {
  const systemLocale = (Intl.DateTimeFormat().resolvedOptions().locale || "zh-CN").toLowerCase();
  if (systemLocale.startsWith("en")) {
    return "en-US";
  }
  if (systemLocale.startsWith("pt")) {
    return "pt-BR";
  }
  return "zh-CN";
};

export const translateMobileText = (value: string, locale: SupportedMobileLocale) => {
  if (locale === "zh-CN" || !/[\u3400-\u9fff]/.test(value)) {
    return value;
  }
  const { exact, template } = sharedLookups[locale];
  const exactMatch = mobileOnlyTranslations[locale].get(value) ?? exact.get(value);
  if (exactMatch) {
    return exactMatch;
  }
  for (const pair of template) {
    const match = pair.pattern?.exec(value);
    if (!match) {
      continue;
    }
    return (pair.placeholders ?? []).reduce(
      (translated, placeholder, index) => translated.replace(`{{${placeholder}}}`, match[index + 1] ?? ""),
      pair.target
    );
  }
  return value;
};

let currentResolvedMobileLocale: SupportedMobileLocale = resolveSystemLocale();
export const translateCurrentMobileText = (value: string) => translateMobileText(value, currentResolvedMobileLocale);

const MobileLocaleContext = createContext<MobileLocaleContextValue>({
  preference: "system",
  resolvedLocale: resolveSystemLocale(),
  setPreference: () => undefined,
  translate: (value) => value,
});

export const MobileLocaleProvider = ({ children }: { children: ReactNode }) => {
  const [preference, setPreferenceState] = useState<MobileLocalePreference>("system");

  useEffect(() => {
    let active = true;
    void readMobileLocalePreference().then((storedPreference) => {
      if (active) {
        setPreferenceState(storedPreference);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const resolvedLocale = preference === "system" ? resolveSystemLocale() : preference;
  currentResolvedMobileLocale = resolvedLocale;
  const value = useMemo<MobileLocaleContextValue>(
    () => ({
      preference,
      resolvedLocale,
      setPreference: (nextPreference) => {
        setPreferenceState(nextPreference);
        void writeMobileLocalePreference(nextPreference);
      },
      translate: (text) => translateMobileText(text, resolvedLocale),
    }),
    [preference, resolvedLocale]
  );

  return <MobileLocaleContext.Provider value={value}>{children}</MobileLocaleContext.Provider>;
};

export const useMobileLocale = () => useContext(MobileLocaleContext);