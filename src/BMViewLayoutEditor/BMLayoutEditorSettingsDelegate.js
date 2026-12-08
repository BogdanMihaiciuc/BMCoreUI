// @type interface BMLayoutEditorSettingsViewDelegate

/**
 * The specification for a `BMLayoutEditorSettingsViewDelegate` object, which is used by a settings view to obtain information about available
 * size classes, available view settings and to perform actions exposed by view settings such as selecting views or deleting constraints.
 */
function BMLayoutEditorSettingsViewDelegate() {} // <constructor>

BMLayoutEditorSettingsViewDelegate.prototype = {

    /**
     * Invoked by a layout editor settings view to determine the currently active size class based on which
     * to show and hide settings.
     * 
     * Delegate objects may optionally implement this method to return the size class that is currently active,
     * overriding the default container-based size class.
     * @param settings <BMLayoutEditorSettingsView>         The calling settings view.
     * @returns <BMLayoutSizeClass, nullable>               The size class to use.
     */
    layoutSettingsActiveSizeClass(settings) {
        
    },

    /**
     * Invoked by a layout editor settings view to open a variations menu at the specified point with an action handler
     * that should be invoked when a variation is selected on the menu.
     * @param settings <BMLayoutEditorSettingsView>         The calling settings view.
     * @param point <BMPoint>                               The point at which to show the menu.
     * {
     *  @param kind <BMMenuKind>                            The kind of menu to show.
     *  @param action <void ^ (BMLayoutSizeClass)>          A callback that should be invoked with the size class
     *                                                      selected in the menu when an entry is selected.
     * }
     */
    layoutSettingsShowVariationsMenuAtPoint(settings, point, {kind, action}) {
        
    },

    /**
     * Invoked by a layout editor settings view to select the specified view. Delegates implementing this method should
     * select the specified view and invoke {@link BMLayoutEditorSettingsView.layoutEditorDidSelectView} to update this settings
     * view's content to that view.
     * @param settings <BMLayoutEditorSettingsView>         The calling settings view.
     * @param view <BMView>                                 The view to select.
     */
    layoutSettingsSelectView(settings, view) {
        
    },

    /**
     * Invoked by a layout editor settings view to select the specified view. Delegates implementing this method should
     * select the specified view and invoke {@link BMLayoutEditorSettingsView.layoutEditorDidSelectView} to update this settings
     * view's content to that view.
     * @param settings <BMLayoutEditorSettingsView>         The calling settings view.
     * @param constraint <BMLayoutConstraint>               The constraint to select.
     * {
     *  @param withReferenceView <BMView>                   The reference view from the perspective of which to show this
     *                                                      constraint's properties.
     * }
     */
    layoutSettingsSelectConstraint(settings, constraint, {withReferenceView}) {
        
    },

    /**
     * Invoked by a layout editor settings view to determine if any additional cell classes must be registered to support
     * any non-standard setting kinds. Delegate objects must implement this method and return a dictionary containing the custom
     * setting kinds as keys and the associated cell classes as values. These cell classes must extend from {@link BMLayoutEditorSettingsCell}.
     * @param settings <BMLayoutEditorSettingsView>                         The calling settings view.
     * @return <Dictionary<Class extends BMLayoutEditorSettingsCell>>       A dictionary containing the cell classes to register.
     */
    layoutSettingsCellClasses(settings) {
        
    },

    /**
     * Invoked by a layout editor settings view to update the value on the specified setting.
     * Delegate objects implementing this method must update the appropriate model data corresponding
     * to the specified setting.
     * @param settings <BMLayoutEditorSettingsView>         The calling settings view.
     * @param value <AnyObject>                             The updated value. The type of this value is specified by the cell
     *                                                      class registered for the setting kind of the updated setting.
     * {
     *  @param forSetting <BMLayoutEditorSetting>           The setting whose value updated.
     * }
     */
    layoutSettingsSetValue(settings, value, {forSetting}) {
        
    },
    
};

// #endtype

// @type interface BMLayoutEditorSettingsDelegate

/**
 * The specification for a `BMLayoutEditorSettingsDelegate` object, which is used to provide information to the layout editor regarding the variation status of
 * settings and implements the behvaiour for when settings are changed.
 *
 * The `BMView` and `BMLayoutConstraint` classes implement this interface for standard settings. View subclasses can override these methods and provide
 * additional settings and behaviours for them. Whenever these methods are overridden, the subclasses should invoke the superclass implementation to allow
 * the correct handling of standard settings.
 * 
 * All of the methods defined in this protocol are required; omitting any method will lead to a runtime error when the layout editor
 * attempts to invoke it on the delegate object.
 */
function BMLayoutEditorSettingsDelegate() {} // <constructor>

BMLayoutEditorSettingsDelegate.prototype = {

    /**
     * Invoked by the layout editor to determine which variations are currently active for the
     * setting given as a parameter.
     * @param editor <BMLayoutEditor>           The layout editor invoking this method.
     * @param setting <BMLayoutEditorSetting>   The setting for which to retrieve variations.
     * @return <[BMLayoutVariation]>            An array of active variations.
     */
    layoutEditorActiveVariationsForSetting(editor, setting) {

    },

    /**
     * Invoked by the layout editor when the value for a setting changes. If the value that changed
     * is specific to a size class, that size class will be given as a parameter.
     * @param editor <BMLayoutEditor>           The layout editor invoking this method.
     * @param value <AnyObject>                                 The new value of the setting.
     * {
     *  @param setting <BMLayoutEditorSetting>                  The setting that was changed.
     *  @param forSizeClass <BMLayoutSizeClass, nullable>       If specified, this indicates that the new value applies to a certain size class.
     *                                                          In this case, the value of this parameter indicates the size class to which the new value applies.
     * }
     */
    layoutEditorSettingValueDidChange(editor, value, {setting, forSizeClass}) {

    }

};

// @endtype
