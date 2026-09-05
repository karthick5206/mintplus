package com.mintplus.ui.screens.home

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.padding
import com.mintplus.shared.network.dto.CategoryDto
import com.mintplus.shared.viewmodel.CategoryListViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CategoryListScreen(onBack: () -> Unit, onCategoryClick: (CategoryDto) -> Unit) {
    val viewModel: CategoryListViewModel = koinViewModel()
    val uiState by viewModel.uiState.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("All categories") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        when {
            uiState.isLoading && uiState.categories.isEmpty() -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.categories.isEmpty() ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            else -> LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(MintSpacing.md),
                horizontalArrangement = Arrangement.spacedBy(MintSpacing.sm),
                verticalArrangement = Arrangement.spacedBy(MintSpacing.sm),
            ) {
                items(uiState.categories) { category ->
                    Card(
                        modifier = Modifier.clickable { onCategoryClick(category) },
                    ) {
                        Text(
                            category.name,
                            style = MaterialTheme.typography.titleSmall,
                            modifier = Modifier.padding(MintSpacing.md),
                        )
                        Text(
                            "${category.productCount} products",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(start = MintSpacing.md, bottom = MintSpacing.md),
                        )
                    }
                }
            }
        }
    }
}
