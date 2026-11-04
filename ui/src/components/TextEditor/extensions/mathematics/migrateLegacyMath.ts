import type { Editor } from '@tiptap/core';
import * as Config from '@/config';

// Converts legacy $$...$$ text (from the Tiptap 2 Pro extension) into inlineMath nodes.
// Tiptap's migrateMathStrings assumes single-$ delimiters and would keep one $ on each side.
const migrateLegacyMath = (editor: Editor): void => {
    const { inlineMath } = editor.schema.nodes;
    const replacements: { from: number; to: number; latex: string }[] = [];

    editor.state.doc.descendants((node, pos, parent, index) => {
        if (!node.isText || !node.text?.includes('$$') || !parent?.canReplaceWith(index, index + 1, inlineMath)) {
            return;
        }
        for (const match of node.text.matchAll(Config.values.latexRegex)) {
            const from = pos + (match.index ?? 0);
            replacements.push({ from, to: from + match[0].length, latex: match[1] });
        }
    });

    if (!replacements.length) return;

    const { tr } = editor.state;
    // apply from the end so earlier positions stay valid
    replacements.reverse().forEach(({ from, to, latex }) => tr.replaceWith(from, to, inlineMath.create({ latex })));
    tr.setMeta('addToHistory', false);
    editor.view.dispatch(tr);
};

export default migrateLegacyMath;
