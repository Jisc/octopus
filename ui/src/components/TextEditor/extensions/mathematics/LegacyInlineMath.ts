import { mergeAttributes } from '@tiptap/core';
import { InlineMath } from '@tiptap/extension-mathematics';

const LegacyInlineMath = InlineMath.extend({
    renderHTML({ node, HTMLAttributes }) {
        return ['span', mergeAttributes(HTMLAttributes, { 'data-type': 'inline-math' }), `$$${node.attrs.latex}$$`];
    }
});

export default LegacyInlineMath;
