package com.mintplus.shared.di

import org.koin.core.module.Module

/** Supplies platform-specific bindings (currently just persistent key-value Settings). */
expect val platformModule: Module
