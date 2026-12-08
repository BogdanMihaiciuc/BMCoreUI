// @ts-check

import {YES, NO, BMExtend} from '../Core/BMCoreUI'
import {BMPointMake} from '../Core/BMPoint'
import {__BMVelocityAnimate, BMAnimationContextGetCurrent, BMHook, BMAnimationBeginWithDuration, BMAnimationApply, BMAnimationContextBeginStatic} from '../Core/BMAnimationContext'
import {BMView} from '../BMView/BMView_v2.5'
import { _BMLayoutEditorCollectionSettingsPanel } from './BMLayoutEditorSettingsPanel'
import { _BMLayoutEditorViewLayoutSettingsTab, _BMLayoutEditorViewSettingsPanel } from './BMLayoutEditorViewSettings'
import { _BMLayoutEditorConstraintSettingsPanel } from './BMLayoutEditorConstraintSettings'
import { _BMLayoutEditorViewGroupSettingsPanel } from './BMLayoutEditorViewGroupSettings'

// Resolves an import order issue causing setting panel's subclasses to be imported before it
_BMLayoutEditorCollectionSettingsPanel._BMLayoutEditorViewLayoutSettingsTab = _BMLayoutEditorViewLayoutSettingsTab;

/**
 * Returns the URL to the given image based on whether CoreUI is running within thingworx or standalone.
 * @path <String>           The image path.
 * @return <String>         The appropriate URL.
 */
export function _BMURLOfImageAtPath(path) {
    return (('TW' in window) ? '/Thingworx/Common/extensions/BMCoreUI/ui/BMCoreUI/' : '') + path;
}

// @type BMLayoutEditorSettingsView extends BMView

/**
 * The layout editor settings view manages the settings sidebar of the layout editor. It is responsible for creating the various
 * settings panels that display the actual settings and maintaining a back stack used for navigation when selecting between the
 * various options displayed by those panels.
 */
export function BMLayoutEditorSettingsView() {} // <constructor>

export const _BMLayoutEditorSettingsView = BMLayoutEditorSettingsView;

BMLayoutEditorSettingsView.prototype = BMExtend(Object.create(BMView.prototype), {
    constructor: _BMLayoutEditorSettingsView,

    /**
     * The layout editor managing this view.
     */
    _editor: undefined, // <BMLayoutEditor or BMLayoutEditorSettingsViewDelegate>

    /**
     * The delegate object providing context to this settings view.
     */
    get delegate() { // <BMLayoutEditorSettingsViewDelegate>
        return this._editor;
    },
    
    /**
     * An array of settings panels that are currently in the setting pane's backstack.
     */
    _panels: undefined, // <[_BMLayoutEditorSettingsPanel]>

    /**
     * When this settings view is displayed in a tool window, this property contains a reference
     * to that window.
     */
    _window: undefined, // <BMWindow, nullable>

    get window() {
        return this._window;
    },

    /**
     * Set to `YES` after the user dismisses the settings window via the close button.
     * After it is set to `YES`, the window will no longer open after selecting a view.
     */
    _dismissedByUser: NO, // <Boolean>

    /**
     * The class to instantiate for view settings when a view is selected.
     */
    viewSettingsPanelClass: _BMLayoutEditorViewSettingsPanel, // <Class extends _BMLayoutEditorSettingsPanel>

    /**
     * The class to instantiate for view group settings when multiple views are selected.
     */
    viewGroupSettingsPanelClass: _BMLayoutEditorViewGroupSettingsPanel, // <Class extends _BMLayoutEditorSettingsPanel>
    
    /**
     * The class to instantiate for constraint settings when a constraint is selected.
     */
    constraintSettingsPanelClass: _BMLayoutEditorConstraintSettingsPanel, // <Class extends _BMLayoutEditorSettingsPanel>

    /**
     * The currently displayed settings panel.
     */
    get currentPanel() { // <_BMLayoutEditorSettingsPanel, nullable>
        return this._panels[this._panels.length - 1];
    },

    /**
     * The base {@link BMView} initializer should not be directly invoked on this settings view.
     * @param node <DOMNode>                    The DOM node to be used by the settings view.
     * @return <BMLayoutEditorSettingsView>     This settings view.
     */
    // initWithDOMNode(node) {
    // }

    /**
     * Designated initializer. Initializes this settings view with the given DOM node.
     * @param node <DOMNode>                                                        The DOM node to be used by the settings view.
     * {
     *  @param editor <BMLayoutEditor or BMLayoutEditorSettingsViewDelegate>        The delegate providing context to this settings view or the
     *                                                                              layout editor managing this view. When this is not set to a layout editor
     *                                                                              the {@link viewSettingsPanelClass}, {@link viewGroupSettingsPanelClass} and
     *                                                                              {@link constraintSettingsPanelClass} properties must be set to custom classes
     *                                                                              that support non-layout editor delegates.
     * }
     * @return <BMLayoutEditorSettingsView>                                         This settings view.
     */
    initWithDOMNode(node, {forEditor: editor}) {
        BMView.prototype.initWithDOMNode.call(this, node);

        this.node.style.overflow = 'hidden';
        this._editor = editor;
        this._panels = [];

        return this;
    },

    // @override - BMWindowDelegate
    async windowWillAppear(window) {
        if (this._panels.length && this._panels[this._panels.length - 1]._awaitsLayout) {
            await 0;
            const panel = this._panels[this._panels.length - 1];
            panel.view.needsLayout = YES;
            panel.view.layoutIfNeeded();
            panel.settingsPanelDidLayoutView();
            panel._awaitsLayout = NO;
        }
    },

    /**
     * Prepares the given settings panel for display.
     * @param panel <_BMLayoutEditorSettingsPanel>      The panel to display.
     * {
     *  @param withBackButton <Boolean, nullable>       Controls whether this panel will contain a back button.
     * }
     */
    _provisionPanel(panel, {withBackButton: backButton} = {withBackButton: NO}) {
        panel._settingsView = this;

        // Create a container that will contain both the panel's content and its title view
        const container = BMView.view();
        this.addSubview(container);
        container.leading.equalTo(this.leading).isActive = YES;
        container.trailing.equalTo(this.trailing).isActive = YES;
        container.top.equalTo(this.top).isActive = YES;
        container.bottom.equalTo(this.bottom).isActive = YES;
        panel._container = container;
        container.node.classList.add('BMLayoutEditorDetails');
        container.node.style.cssText = 'border: none !important;'
        container.node.style.overflow = 'hidden';

        // Create a view that will contain the panel's content
        const view = BMView.view();
        container.addSubview(view);

        view.leading.equalTo(container.leading).isActive = YES;
        view.trailing.equalTo(container.trailing).isActive = YES;
        view.bottom.equalTo(container.bottom).isActive = YES;

        panel._view = view;

        // Create a title view for the panel
        const titleView = BMView.view();
        titleView.node.innerText = (backButton ? '‹ ' : '') + panel.title || '';
        titleView.node.className = 'BMWindowTitle BMLayoutEditorDetailsTitle';
        let titleViewLeading = 64;
        if (backButton) {
            titleView.node.classList.add('BMLayoutEditorDetailsItemReadonlyValueClickable');
            titleView.node.classList.add('BMLayoutEditorDetailsBackButton');
            titleViewLeading -= 8;
        }
        titleView.node.style.zIndex = 1;
        titleView.supportsAutomaticIntrinsicSize = YES;
        container.addSubview(titleView);

        titleView.leading.equalTo(container.leading, {plus: titleViewLeading}).isActive = YES;
        titleView.trailing.lessThanOrEqualTo(container.trailing, {plus: -16}).isActive = YES;
        titleView.height.greaterThanOrEqualTo(32).isActive = YES;
        titleView.top.equalTo(container.top, {plus: 12}).isActive = YES;
        panel._titleView = titleView;

        view.top.equalTo(titleView.bottom, {plus: 12}).isActive = YES;

        if (backButton) {
            titleView.node.addEventListener('click', e => this.popPanel());
        }

        // Instruct the panel to set up its contents
        panel.settingsPanelDidLoad();

        if (this._window && !this._window._visible) {
            panel._awaitsLayout = YES;
        }
        else {
            // Perform layout
            this.layoutIfNeeded();
            panel.settingsPanelDidLayoutView();
        }
    },

    /**
     * Selects the given view, creating a settings panel for it and pushing it onto the settings stack.
     * @param view <BMView>         The view to select. This must be part of the layout hierarchy managed by this
     *                              settings view's layout editor.
     */
    selectView(view) {
        // Prevent the settings view from reacting to this selection
        this._ignoresSelection = YES;
        this._editor.layoutSettingsSelectView(this, view);

        // Create and push a panel for this view
        const panel = (new this.viewSettingsPanelClass).initWithSettingsView(this, {forView: view});
        this._provisionPanel(panel, {withBackButton: YES});
        this.pushPanel(panel);

        // Restore the usual selection behaviour
        this._ignoresSelection = NO;
    },

    /**
     * Invoked upon the layout editor selecting a view. Clears the current settings stack, then creates a settings
     * panel for the selected view and pushes it onto the stack.
     * @param view <BMView>         The view that was selected.
     */
    layoutEditorDidSelectView(view) {
        if (this._ignoresSelection) return;

        let animated = YES;

        if (this._window && !this._window._visible) {
            animated = NO;
        }

        const panel = (new this.viewSettingsPanelClass).initWithSettingsView(this, {forView: view});
        this._provisionPanel(panel);

        this.resetToPanel(panel, {animated});
    },

    /**
     * Invoked upon the layout editor selecting a goup views. Clears the current settings stack, then creates a settings
     * panel for multiple views and pushes it onto the stack.
     * @param views <[BMView]>          The views that were selected.
     */
    layoutEditorDidSelectViews(views) {
        if (this._panels[0] instanceof this.viewGroupSettingsPanelClass) {
            this._panels[0].views = views;
            return;
        }
        if (this._ignoresSelection) return;

        let animated = YES;

        if (this._window && !this._window._visible) {
            animated = NO;
        }

        const panel = (new this.viewGroupSettingsPanelClass).initWithSettingsView(this, {forViews: views});
        this._provisionPanel(panel);

        this.resetToPanel(panel, {animated});
    },

    /**
     * Selects the given constraint with the given view as a reference, creating a settings panel for it and pushing it
     * onto the settings stack.
     * @param constraint <BMLayoutConstraint>       The constraint to select. This must be part of the layout hierarchy managed by
     *                                              this setting view's layout editor.
     * {
     *  @param withReferenceView <BMView>           The view from which the constraint was selected.
     * }
     */
    selectConstraint(constraint, {withReferenceView: view}) {
        // Prevent the settings view from reacting to this selection
        this._ignoresSelection = YES;
        this._editor.layoutSettingsSelectConstraint(this, constraint, {withReferenceView: view});

        // Create and push a panel for this view
        const panel = (new this.constraintSettingsPanelClass).initWithSettingsView(this, {forConstraint: constraint, withReferenceView: view});
        this._provisionPanel(panel, {withBackButton: YES});
        this.pushPanel(panel);

        // Restore the usual selection behaviour
        this._ignoresSelection = NO;
    },

    /**
     * Invoked upon the layout editor selecting a constraint. Clears the current settings stack, then creates a settings
     * panel for the selected constraint and pushes it onto the stack.
     * @param constrant <BMLayoutConstraint>        The constraint that was selected.
     * {
     *  @param withReferenceView <BMView>           The view from which the constraint was selected.
     * }
     */
    layoutEditorDidSelectConstraint(constraint, {withReferenceView: view}) {
        if (this._ignoresSelection) return;

        let animated = YES;

        if (this._window && !this._window._visible) {
            animated = NO;
        }

        const panel = (new this.constraintSettingsPanelClass).initWithSettingsView(this, {forConstraint: constraint, withReferenceView: view});
        this._provisionPanel(panel, {withBackButton: YES});

        this.pushPanel(panel, {animated});
    },

    /**
     * Invoked upon the layout editor changing the currently selected layout size class.
     * This method in turns forwards this message to the settings panels currently in the back stack,
     * allowing them to customize their options for this size class change.
     * @param sizeClass <BMLayoutSizeClass>     The size class that was selected by the layout editor.
     */
    layoutEditorDidSelectSizeClass(sizeClass) {
        for (const panel of this._panels) {
            panel.layoutEditorDidSelectSizeClass(sizeClass);
        }
    },

    /**
     * Clears the back stack, then pushes the given panel onto the stack, making it visible. This change will be animated.
     * @param panel <_BMLayoutEditorSettingsPanel, nullable>        The panel to display. If `undefined`, the settings view will be cleared.
     * {
     *  @param animated <Boolean, nullable>                         Defaults to `YES`. If set to `YES`, this change will be animated.
     * }
     * @return <Promise<void>>                                      A promise that resolves when this operation completes.
     */
    async resetToPanel(panel, {animated = YES} = {animated: YES}) {
        // Unload everything except the current panel
        const currentPanel = this.currentPanel;

        for (const panel of this._panels) {
            if (panel != currentPanel) {
                panel.settingsPanelWillUnload();
                panel._container.release();
            }
        }

        // If there is no current panel, just display the given panel immediately
        if (!currentPanel) {
            if (panel) {
                this._panels.push(panel);
                this._ignoresSelection = YES;
                panel.settingsPanelWillAppear(NO);
                this._ignoresSelection = NO;
                panel.settingsPanelDidAppear(NO);
            }
            return;
        }

        this._panels = panel ? [panel] : [];

        if (currentPanel) {
            // Animate the outgoing panel, if it exists
            currentPanel.settingsPanelWillDisappear(YES);
            if (animated) BMAnimationBeginWithDuration(200, {easing: 'easeInOutQuad'});
            
            //const frame = currentPanel._container.frame.copy();
            //frame.offsetWithX(0, {y: 128});
            //currentPanel._container.frame = frame;
            currentPanel._container.opacity = 0;
            if (animated) {
                const controller = BMAnimationContextGetCurrent().controllerForObject(currentPanel._container, {node: currentPanel._container.node});
                controller.registerBuiltInPropertiesWithDictionary({scaleX: .85, scaleY: .85});
            }
            else {
                BMHook(currentPanel._container.node, {scaleX: .85, scaleY: .85});
            }
        }
        else {
            if (panel && animated) BMAnimationBeginWithDuration(200, {easing: 'easeInOutQuad'});
        }

        if (panel) {
            // Prepare the incoming panel for the animation
            BMAnimationContextBeginStatic();
            this._ignoresSelection = YES;
            panel.settingsPanelWillAppear(YES);
            this._ignoresSelection = NO;
            /*const initialFrame = panel._container.frame.copy();
            const animationFrame = initialFrame.copy();
            animationFrame.offsetWithX(0, {y: 256});
            panel._container.frame = animationFrame;*/
            panel._container.opacity = 0;

            BMHook(panel._container.node, {scaleX: 1.23, scaleY: 1.23});
            if (animated) BMAnimationApply();
    
            // Animate the incoming panel
            if (animated) {
                const controller = BMAnimationContextGetCurrent().controllerForObject(panel._container, {node: panel._container.node});
                controller.registerBuiltInPropertiesWithDictionary({scaleX: 1, scaleY: 1});
            }
            else {
                BMHook(panel._container.node, {scaleX: 1, scaleY: 1});
            }
            //panel._container.frame = initialFrame;
            panel._container.opacity = 1;
        }

        if ((panel || currentPanel) && animated) await BMAnimationApply();

        if (currentPanel) {
            // Perform any cleanup needed after the animation
            currentPanel.settingsPanelDidDisappear(YES);
            currentPanel.settingsPanelWillUnload();
            currentPanel._container.release();
        }

        if (panel) panel.settingsPanelDidAppear(YES);
    },

    /**
     * Pushes the given panel onto the back stack, making it visible. This change will be animated.
     * @param panel <_BMLayoutEditorSettingsPanel>          The panel to push.
     * {
     *  @param animated <Boolean, nullable>                         Defaults to `YES`. If set to `YES`, this change will be animated.
     * }
     * @return <Promise<void>>                              A promise that resolves when this operation completes.
     */
    async pushPanel(panel, {animated = YES} = {animated: YES}) {
        const currentPanel = this.currentPanel;
        this._panels.push(panel);

        if (currentPanel) {
            // Animate the outgoing panel, if it exists
            if (animated) BMAnimationBeginWithDuration(200, {easing: 'easeInOutQuad'});
            currentPanel.settingsPanelWillDisappear(YES);
            
            const frame = currentPanel._container.frame.copy();
            frame.offsetWithX(-frame.width / 2 | 0, {y: 0});
            currentPanel._container.frame = frame;
            currentPanel._container.opacity = 0;
        }
        else {
            if (animated) BMAnimationBeginWithDuration(200, {easing: 'easeInOutQuad'});
        }

        // Prepare the incoming panel for the animation
        BMAnimationContextBeginStatic();
        const initialFrame = panel._container.frame.copy();
        const animationFrame = initialFrame.copy();
        animationFrame.offsetWithX(initialFrame.width, {y: 0});
        panel._container.frame = animationFrame;
        BMAnimationApply();
        this._ignoresSelection = YES;
        panel.settingsPanelWillAppear(YES);
        this._ignoresSelection = NO;

        // Animate the incoming panel
        panel._container.frame = initialFrame;

        if (animated) await BMAnimationApply();

        // Perform any cleanup needed after the animation
        currentPanel.settingsPanelDidDisappear(YES);
        currentPanel._container.isVisible = NO;

        panel.settingsPanelDidAppear(YES);
    },

    /**
     * Pops the topmost settings panel from the back stack, revealing the previous one. This change will be animated.
     * @return <Promise<void>>                              A promise that resolves when this operation completes.
     */
    async popPanel() {
        const currentPanel = this.currentPanel;
        currentPanel._container.node.style.pointerEvents = 'none';
        this._panels.pop();

        // Animate the outgoing panel
        BMAnimationBeginWithDuration(200, {easing: 'easeInOutQuad'});
        currentPanel.settingsPanelWillDisappear(YES);
        
        const frame = this.frame.copy();
        frame.origin = BMPointMake();
        frame.offsetWithX(frame.width , {y: 0});
        currentPanel._container.frame = frame;

        const previousPanel = this.currentPanel;

        if (previousPanel) {
            // Prepare the incoming panel for the animationƒ
            BMAnimationContextBeginStatic();
            const initialFrame = this.frame.copy();
            initialFrame.origin = BMPointMake();
            const animationFrame = initialFrame.copy();
            animationFrame.offsetWithX(-frame.width / 2 | 0, {y: 0});
            previousPanel._container.frame = animationFrame;
            previousPanel._container.opacity = 0;
            previousPanel._container.isVisible = YES;
            BMAnimationApply();
            this._ignoresSelection = YES;
            previousPanel.settingsPanelWillAppear(YES);
            this._ignoresSelection = NO;
    
            // Animate the incoming panel
            previousPanel._container.frame = initialFrame;
            previousPanel._container.opacity = 1;

            if (previousPanel._awaitsLayout) {
                BMAnimationContextBeginStatic();
                previousPanel._titleView.invalidateIntrinsicSize();
                previousPanel.view.needsLayout = YES;
                previousPanel.view.layoutIfNeeded();
                previousPanel.settingsPanelDidLayoutView();
                previousPanel._awaitsLayout = NO;
                BMAnimationApply();
            }
        }

        await BMAnimationApply();

        // Perform any cleanup needed after the animation
        currentPanel.settingsPanelDidDisappear(YES);
        currentPanel.settingsPanelWillUnload();
        currentPanel._container.release();

        if (previousPanel) previousPanel.settingsPanelDidAppear(YES);
    }
});

/**
 * Constructs and initializes a settings view for the given node.
 * @param node <DOMNode>                                The DOM node to be used by the settings view.
 * {
 *  @param editor <BMLayoutEditorSettingsViewDelegate>  The settings delegate providing context to this settings view..
 * }
 * @return <BMLayoutEditorSettingsView>                 A settings view.
 */
_BMLayoutEditorSettingsView.settingsViewWithNode = function (node, {forEditor: editor}) {
    return (new _BMLayoutEditorSettingsView).initWithDOMNode(node, {forEditor: editor});
}

// @endtype
