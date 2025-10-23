;(function(DocApi, window, document) {
    //接口回调函数
    var InterfaceCallback = {};
    //记录是否已注册监听
    var IsRegisterListener = false;
    //记录监听文档时间戳
    var monitorTimeStamp = 0;
    //更新监听方法
    var MethodListener = function(timeStamp, fn) {
        if (!IsRegisterListener) {
            IsRegisterListener = true;
            window.addEventListener('message', ListenerCallback);
        }
        if (fn && typeof (fn) == 'function') {
            InterfaceCallback[timeStamp] = fn;
        }
    };
    //获取唯一标识
    var GetUUID = function() {
        return new Date().getTime() + Math.random().toString(36).substr(2);
    };
    //监听器回调函数
    var ListenerCallback = function(event) {
        try {
            //判断是否存在监听方法
            if (InterfaceCallback && event.data.timeStamp && InterfaceCallback[event.data.timeStamp] && typeof (InterfaceCallback[event.data.timeStamp]) == 'function') {
                //执行监听方法
                InterfaceCallback[event.data.timeStamp](event.data.data);
                //判断是否文档监听时间戳
                if (monitorTimeStamp != 0 && monitorTimeStamp == event.data.timeStamp) {
                } else {
                    //移除监听方法
                    delete InterfaceCallback[event.data.timeStamp];
                }
            }
        } catch (e) {
            try {
                if (event.data.timeStamp) {
                    //移除监听方法
                    delete InterfaceCallback[event.data.timeStamp];
                }
            } catch (ex) {}
        }
    };
    DocApi.DocEditor = function(iframeId, config) {
        var iframeObj = document.getElementById(iframeId).contentWindow;
        return {
            /**
             * 显示提示信息
             */
            info : function(data) {
                var params = {
                    type : 'api',
                    method : 'info',
                    data : data
                };
                iframeObj.postMessage(params, '*');
            },
            /**
             * 显示进度信息
             */
            progress : function(data, fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'progress',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 关闭对话框
             */
            closeDialog : function(data) {
                var params = {
                    type : 'api',
                    method : 'closeDialog',
                    data : data
                };
                iframeObj.postMessage(params, '*');
            },
            /**
             * 文档是否改变
             */
            isChangeFile : function(fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'isChangeFile',
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 保存文档
             */
            save : function(data, fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'save',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 打印文档
             */
            print : function() {
                var params = {
                    type : 'api',
                    method : 'print'
                };
                iframeObj.postMessage(params, '*');
            },
            /**
             * 下载
             */
            download : function(fn){
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'download',
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 刷新
             */
            refresh : function() {
                var params = {
                    type : 'api',
                    method : 'refresh'
                };
                iframeObj.postMessage(params, '*');
            },
            /**
             * 在焦点位置插入图片
             * @param data
             */
            insertImage : function(data) {
                var params = {
                    type : 'api',
                    method : 'insertImage',
                    data : data
                };
                iframeObj.postMessage(params, '*');
            },
            /**
             * 重命名并且强制保存文档
             */
            renameAndForceSave : function(data, fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'renameAndForceSave',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 文档加载完成回调
             */
            documentReady : function(fn) {
                MethodListener('ready', fn);
            },
            /**
             * 文档加载配置信息
             */
            documentConfig : function(data, fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'documentConfig',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 判断是否空文档
             */
            isEmptyDocument : function(fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'isEmptyDocument',
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 监听文档指定操作
             */
            documentMonitor : function(data, fn) {
                monitorTimeStamp = data;
                var params = {
                    type : 'api',
                    method : 'documentMonitor',
                    timeStamp : monitorTimeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(monitorTimeStamp, fn);
            },
            /**
             * 移除监听操作
             */
            removeMonitor : function(fn){
                var params = {
                    type : 'api',
                    method : 'removeMonitor',
                    timeStamp : monitorTimeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(monitorTimeStamp, function(success){
                    monitorTimeStamp = 0;
                    fn(success);
                });
            },
            /**
             * 切换模板
             */
            switchTemplate : function(data, fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'switchTemplate',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 切换正文内容到指定书签模板
             */
            textToTemplate : function(data, fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'textToTemplate',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 获取文档字数
             */
            getWordCount : function(fn) {
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'getWordCount',
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 获取文档模式
             */
            getDocumentMode:function(fn){
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'getDocumentMode',
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 获取文档属性
             */
            documentProperty:function(fn){
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'documentProperty',
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 设置文档模式
             */
            setDocumentMode:function(data, fn){
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'setDocumentMode',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 设置文档属性
             */
            setDocumentProperty:function(data, fn){
                var timeStamp = GetUUID();
                var params = {
                    type : 'api',
                    method : 'setDocumentProperty',
                    data : data,
                    timeStamp : timeStamp
                };
                iframeObj.postMessage(params, '*');
                MethodListener(timeStamp, fn);
            },
            /**
             * 下载版式文件
             */
            downloadFormat:function(){
                var params = {
                    type : 'api',
                    method : 'downloadFormat'
                };
                iframeObj.postMessage(params, '*');
            },
            /**
             * 文本操作
             */
            text : {
                /**
                 * 获取选中的文本
                 */
                getSelectedText : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'getSelectedText',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 替换选中文本
                 */
                replaceSelectedText : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'replaceSelectedText',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 在选中文本处插入文本
                 */
                insertTextBySelected : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'insertTextBySelected',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },

                /**
                 * 以打字的方式，逐字插入文本
                 */
                insertTypingText : function(data) {
                    var params = {
                        type : 'api',
                        method : 'insertTypingText',
                        data : data
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 选中焦点位置的句子文本
                 */
                selectedSentenceText : function(data) {
                    var params = {
                        type : 'api',
                        method : 'selectedSentenceText',
                        data : data
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 获取每页页码与内容
                 */
                eachPageContent : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'eachPageContent',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 获取所有的文本
                 */
                getAllText : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'getAllText',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
            },
            /**
             * 文档校验
             */
            check : {
                /**
                 * 加载范文
                 */
                modelEssay : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'pasteHtml',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 勘误校验
                 */
                corrigendumCheck : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'corrigendumCheck',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 敏感词校验
                 */
                sensitiveCheck : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'sensitiveCheck',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 客户端接口显示指定批注
                 */
                customShowComments : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'customShowComments',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 客户端接口隐藏指定批注
                 */
                customHideComments : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'customHideComments',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 显示所有批注
                 */
                showAllComments : function() {
                    var params = {
                        type : 'api',
                        method : 'showAllComments'
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 隐藏所有批注
                 */
                hideAllComments : function() {
                    var params = {
                        type : 'api',
                        method : 'hideAllComments'
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 定位到指定行
                 */
                positionRow:function(data, fn){
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'positionRow',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 下载原稿
                 */
                downloadOriginal:function(){
                    var params = {
                        type : 'api',
                        method : 'downloadOriginal'
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 下载批注稿
                 */
                downloadComment:function(){
                    var params = {
                        type : 'api',
                        method : 'downloadComment'
                    };
                    iframeObj.postMessage(params, '*');
                }
            },
            /**
             * 批注操作
             */
            comment : {
                isNewFile:function(fn){
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'isNewFile',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 判断是否存在批注
                 */
                isExistsComment : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'isExistsComment',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 在焦点位置，打开批注窗口，构建批注
                 */
                createComment : function() {
                    var params = {
                        type : 'api',
                        method : 'createComment'
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 在焦点位置，插入批注
                 * @param data
                 */
                insertComment : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'insertComment',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 修改指定批注
                 * @param data
                 */
                updateComment : function(data) {
                    var params = {
                        type : 'api',
                        method : 'updateComment',
                        data : data
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 获取所有批注
                 */
                allComments : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'allComments',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 接受指定批注
                 * @param id
                 */
                resolveComment : function(id, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'resolveComment',
                        data : id,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 接受所有批注
                 */
                resolveAllComments : function() {
                    var params = {
                        type : 'api',
                        method : 'resolveAllComments'
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 获取批注的坐标
                 * @param id
                 */
                getCommentLocation : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'getCommentLocation',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 删除指定批注
                 * @param id
                 */
                removeComment:function(id){
                    var params = {
                        type:'api',
                        method:'removeComment',
                        data:id
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 删除多个指定批注
                 * @param Array
                 */
                removeMultipleComment:function(ids){
                    var params = {
                        type:'api',
                        method:'removeMultipleComment',
                        data:ids
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 删除所有批注
                 */
                removeAllComments : function() {
                    var params = {
                        type : 'api',
                        method : 'removeAllComments'
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 替换批注中的文本
                 */
                replaceTextComment : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'replaceTextComment',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 替换所有批注中的文本
                 */
                replaceTextAllComment : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'replaceTextAllComment',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 定位批注
                 */
                positionComment : function(id) {
                    var params = {
                        type : 'api',
                        method : 'positionComment',
                        data : id
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 设置批注字体
                 */
                fontComment : function(data) {
                    var params = {
                        type : 'api',
                        method : 'fontComment',
                        data : data
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 批量设置批注字体
                 */
                fontBatchComment : function(data) {
                    var params = {
                        type : 'api',
                        method : 'fontBatchComment',
                        data : data
                    };
                    iframeObj.postMessage(params, '*');
                },
                /**
                 * 设置批注是否可见
                 */
                visibleComment:function(isVisible){
                    var params = {
                        type : 'api',
                        method : 'visibleComment',
                        data : isVisible
                    };
                    iframeObj.postMessage(params, '*');
                }
            },
            /**
             * 表格操作
             */
            table : {
                /**
                 * 创建数据表格
                 */
                createDataTable : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'createDataTable',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 创建表格
                 */
                createTable : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'createTable',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 通过表格名称移除表格
                 */
                removeTable : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'removeTable',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 通过表格名称获取表格标识
                 */
                getTableIdByName : function(name, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'getTableIdByName',
                        data : name,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 创建表格行
                 */
                createTableRow : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'createTableRow',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 更新表格行
                 */
                updateTableRow : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'updateTableRow',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 移除表格行
                 */
                removeTableRow : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'removeTableRow',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 获取表格行数
                 */
                getTableRowCount : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'getTableRowCount',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 获取表格行单元格数
                 */
                getTableCellCount : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'getTableCellCount',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 更新单元格
                 */
                updateTableCell : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'updateTableCell',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                }
            },
            /**
             * 修订模式操作
             */
            track : {
                /**
                 * 设置修订模式
                 */
                setTrackMode:function(data, fn){
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'setTrackMode',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 接受所有修订
                 */
                acceptAllTrack : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'acceptAllTrack',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 拒绝所有修订
                 */
                refuseAllTrack : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'refuseAllTrack',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                }
            },
            /**
             * 书签操作
             */
            bookmark : {
                /**
                 * 获取所有书签名称
                 */
                allBookmarkNames : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'allBookmarkNames',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 删除所有书签
                 */
                deleteAllBookmark : function(fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'deleteAllBookmark',
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 删除指定名称书签
                 */
                deleteBookmarkByName : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'deleteBookmarkByName',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 填充书签数据
                 */
                fillBookmarkData : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'fillBookmarkData',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 提取书签数据
                 */
                extractBookmarkData : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'extractBookmarkData',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                //隐藏红头书签
                hideRedHeadBookmark : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'hideRedHeadBookmark',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                },
                /**
                 * 显示红头书签
                 */
                showRedHeadBookmark : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'showRedHeadBookmark',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                }
            },
            /**
             * 显示模式操作
             */
            display : {
                /**
                 * 改变文档显示模式
                 */
                changeDisplayMode : function(data, fn) {
                    var timeStamp = GetUUID();
                    var params = {
                        type : 'api',
                        method : 'changeDisplayMode',
                        data : data,
                        timeStamp : timeStamp
                    };
                    iframeObj.postMessage(params, '*');
                    MethodListener(timeStamp, fn);
                }
            }
        }
    };
})(window.DocApi = window.DocApi || {}, window, document);