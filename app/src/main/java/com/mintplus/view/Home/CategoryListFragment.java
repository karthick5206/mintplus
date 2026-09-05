package com.mintplus.view.Home;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.mintplus.R;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.CategoryList;
import com.mintplus.data.viewmodel.HomeViewModel;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Home.adapter.AllCategoryAdapter;

import java.util.ArrayList;

import butterknife.BindView;
import butterknife.ButterKnife;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class CategoryListFragment extends Fragment implements onCategoryClick {

    private ArrayList<CategoryList> mAllCategoryList = new ArrayList<>();
    private HomeViewModel mHomeViewModel;
    private AllCategoryAdapter mAllCategoryAdapter;
    private View mView;

    @BindView(R.id.ordersyrecyclerview)
    RecyclerView mCategoryRecyclerview;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        mView = inflater.inflate(R.layout.fragment_categorylist, container, false);
        mHomeViewModel = new ViewModelProvider(this).get(HomeViewModel.class);
        ButterKnife.bind(this, mView);
        return mView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        if (view != null)
            Variableinit();
    }

    private void Variableinit() {
        mCategoryRecyclerview.setLayoutManager(new GridLayoutManager(getActivity(), 3));
        mAllCategoryAdapter = new AllCategoryAdapter(mAllCategoryList, CategoryListFragment.this);
        mCategoryRecyclerview.setAdapter(mAllCategoryAdapter);
        LoadAllCategoryList();
        listenForData();
    }

    private void listenForData() {
        CommonRequest aRequest = new CommonRequest();
        aRequest.VendorID = "1";
        aRequest.Type = "2";
        mHomeViewModel.getAllCategory(aRequest);
    }

    private void LoadAllCategoryList() {
        mHomeViewModel.mAllCategoryLiveData.observe(getViewLifecycleOwner(), categoryResponse -> {
            if (Utils.isSuccess(categoryResponse.ServerMsg)) {
                if (categoryResponse.CategoryList != null) {
                    mAllCategoryList.clear();
                    mAllCategoryList.addAll(categoryResponse.CategoryList);
                    if (mAllCategoryList.size() > 0) {
                        mAllCategoryAdapter.notifyDataSetChanged();
                    }
                }
            }
        });

    }

    @Override
    public void onCategoryClick(int aPosition) {
        Bundle aBundle = new Bundle();
        aBundle.putInt("CategoryId", mAllCategoryList.get(aPosition).ID);
        aBundle.putString("CategoryName", mAllCategoryList.get(aPosition).CategoryName);
        Navigation.findNavController(getView()).navigate(R.id.action_CategoryListFragment_to_ExploreProducts, aBundle);
    }
}

